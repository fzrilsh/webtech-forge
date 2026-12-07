package evaluator

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"reflect"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/fzrilsh/webtech-forge/backend/internal/models"
	_ "github.com/go-sql-driver/mysql"
)

type sqlSlot struct {
	id         int
	dbName     string
	workerUser string
	workerPass string
}

type SQLGrader struct {
	adminDB    *sql.DB
	host       string
	port       string
	contentDir string
	slots      chan sqlSlot
}

func NewSQLGrader(ctx context.Context, host, port, adminUser, adminPass, contentDir string, concurrency int) (*SQLGrader, error) {
	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/?multiStatements=false&parseTime=true&charset=utf8mb4&timeout=5s&readTimeout=5s&writeTimeout=5s",
		adminUser, adminPass, host, port)
	adminDB, err := sql.Open("mysql", dsn)
	if err != nil {
		return nil, fmt.Errorf("open mysql admin: %w", err)
	}
	adminDB.SetMaxOpenConns(concurrency*2 + 4)
	adminDB.SetMaxIdleConns(concurrency + 2)

	if err := adminDB.PingContext(ctx); err != nil {
		return nil, fmt.Errorf("ping mysql admin: %w", err)
	}

	slots := make(chan sqlSlot, concurrency)
	for i := 1; i <= concurrency; i++ {
		dbName := fmt.Sprintf("eval_slot_%d", i)
		workerUser := fmt.Sprintf("eval_worker_%d", i)
		workerPass := randomHex(16)

		// Provision permanent restricted worker account scoped strictly to eval_slot_i
		stmts := []string{
			fmt.Sprintf("CREATE USER IF NOT EXISTS '%s'@'%%' IDENTIFIED BY '%s'", workerUser, workerPass),
			fmt.Sprintf("ALTER USER '%s'@'%%' IDENTIFIED BY '%s'", workerUser, workerPass),
			fmt.Sprintf("REVOKE ALL PRIVILEGES, GRANT OPTION FROM '%s'@'%%'", workerUser),
			fmt.Sprintf("GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, ALTER, INDEX, REFERENCES, CREATE VIEW, TRIGGER, CREATE ROUTINE, ALTER ROUTINE, EXECUTE ON `%s`.* TO '%s'@'%%'", dbName, workerUser),
			"FLUSH PRIVILEGES",
		}
		for _, stmt := range stmts {
			if _, err := adminDB.ExecContext(ctx, stmt); err != nil {
				// Ignore REVOKE failure if fresh user
				if !strings.HasPrefix(stmt, "REVOKE") {
					return nil, fmt.Errorf("init sql worker slot %d (%s): %w", i, stmt, err)
				}
			}
		}

		slots <- sqlSlot{
			id:         i,
			dbName:     dbName,
			workerUser: workerUser,
			workerPass: workerPass,
		}
	}

	return &SQLGrader{
		adminDB:    adminDB,
		host:       host,
		port:       port,
		contentDir: contentDir,
		slots:      slots,
	}, nil
}

func (g *SQLGrader) AdminDB() *sql.DB {
	return g.adminDB
}

func (g *SQLGrader) Close() error {
	return g.adminDB.Close()
}

type sqlSpec struct {
	MaxScore int            `json:"maxScore"`
	Criteria []sqlCriterion `json:"criteria"`
}

type sqlCriterion struct {
	ID                string            `json:"id"`
	Title             string            `json:"title"`
	TopicTag          string            `json:"topicTag"`
	Type              string            `json:"type"` // ddl_schema, ddl_behavior, dml_state, dql_result
	Weight            int               `json:"weight"`
	PassFeedback      string            `json:"passFeedback"`
	FailFeedback      string            `json:"failFeedback"`
	Table             string            `json:"table"`
	ExpectedColumns   []expectedColumn  `json:"expectedColumns"`
	ForbiddenColumns  []string          `json:"forbiddenColumns"`
	ExpectedFKs       []expectedFK      `json:"expectedForeignKeys"`
	SetupSQL          []string          `json:"setupSql"`
	ValidStatements   []string          `json:"validStatements"`
	InvalidStatements []string          `json:"invalidStatements"`
	TargetCheckQuery  string            `json:"targetCheckQuery"`
	ExpectedTarget    [][]any           `json:"expectedTargetRows"`
	ExpectedMinDelta  *int64            `json:"expectedAffectedMin"`
	ProtectTables     []protectTableCfg `json:"protectTables"`
	ReferenceQuery    string            `json:"referenceQuery"`
	StrictOrder       bool              `json:"strictOrder"`
	StrictColumnNames bool              `json:"strictColumnNames"`
	FloatTolerance    float64           `json:"floatTolerance"`
	CheckHidden       bool              `json:"checkHidden"`
}

type expectedColumn struct {
	Name       string  `json:"name"`
	TypePrefix string  `json:"typePrefix"`
	Nullable   *bool   `json:"nullable"`
	Key        string  `json:"key"` // PRI, UNI, MUL
	DefaultVal *string `json:"defaultVal"`
}

type expectedFK struct {
	Column     string `json:"column"`
	RefTable   string `json:"refTable"`
	RefColumn  string `json:"refColumn"`
	DeleteRule string `json:"deleteRule"`
}

type protectTableCfg struct {
	Table       string `json:"table"`
	FilterWhere string `json:"filterWhere"`
}

func (g *SQLGrader) Evaluate(ctx context.Context, job models.EvaluationJob) models.EvaluationResult {
	start := time.Now()
	result := models.EvaluationResult{
		SubmissionID:  job.SubmissionID,
		Status:        "error",
		MaxScore:      100,
		RubricResults: []models.RubricResult{},
	}

	var slot sqlSlot
	select {
	case slot = <-g.slots:
		defer func() { g.slots <- slot }()
	case <-ctx.Done():
		result.Status = "timeout"
		result.RuntimeOutput.Stderr = "Antrean database sedang sibuk. Silakan coba lagi sebentar."
		return result
	}

	graderDirRel, _ := job.GraderConfig["graderDir"].(string)
	graderDir := filepath.Join(g.contentDir, graderDirRel)

	seedBytes, err := os.ReadFile(filepath.Join(graderDir, "seed.sql"))
	if err != nil {
		result.RuntimeOutput.Stderr = "Berkas seed.sql latihan tidak ditemukan."
		return result
	}
	seedSQL := string(seedBytes)

	userSQL := ""
	for _, k := range job.EditableFiles {
		if v, ok := job.Files[k]; ok {
			userSQL = v
			break
		}
	}
	if userSQL == "" {
		userSQL = job.Files["main.sql"]
	}

	if strings.TrimSpace(userSQL) == "" {
		result.Status = "failed"
		result.RuntimeOutput.Stderr = "Editor masih kosong. Tulis perintah SQL Anda terlebih dahulu."
		result.ExecutionTimeMs = int(time.Since(start).Milliseconds())
		return result
	}

	// Mode RUN: execute in ephemeral slot and return table rows / affected rows
	if job.Mode == "run" {
		runOut, execErr := g.executeInSlot(ctx, slot, seedSQL, userSQL)
		result.RuntimeOutput = runOut
		result.ExecutionTimeMs = int(time.Since(start).Milliseconds())
		if execErr != nil {
			result.Status = "error"
			result.RuntimeOutput.Stderr = execErr.Error()
		} else {
			result.Status = "passed"
		}
		return result
	}

	// Mode SUBMIT: load spec.json and run all assertions
	specBytes, err := os.ReadFile(filepath.Join(graderDir, "spec.json"))
	if err != nil {
		result.RuntimeOutput.Stderr = "Berkas spec.json penilai tidak ditemukan."
		return result
	}
	var spec sqlSpec
	if err := json.Unmarshal(specBytes, &spec); err != nil {
		result.RuntimeOutput.Stderr = "Format spec.json tidak valid."
		return result
	}
	if spec.MaxScore > 0 {
		result.MaxScore = spec.MaxScore
	}

	// Prepare clean slot with seed.sql
	workerDB, cleanup, err := g.prepareSlot(ctx, slot, seedSQL)
	if err != nil {
		result.RuntimeOutput.Stderr = "Gagal menyiapkan database uji: " + err.Error()
		return result
	}
	defer cleanup()

	// Snapshot protected tables BEFORE user SQL (for anti-collateral damage checks)
	protectedBefore := map[string][][]string{}
	for _, crit := range spec.Criteria {
		for _, pt := range crit.ProtectTables {
			key := pt.Table + "|" + pt.FilterWhere
			if _, exists := protectedBefore[key]; !exists {
				snap, _ := g.snapshotTable(ctx, slot.dbName, pt.Table, pt.FilterWhere)
				protectedBefore[key] = snap
			}
		}
	}

	// Execute user SQL as restricted worker
	runOut, userErr := g.runUserSQL(ctx, workerDB, userSQL)
	result.RuntimeOutput = runOut
	if userErr != nil {
		result.Status = "error"
		result.RuntimeOutput.Stderr = userErr.Error()
		result.ExecutionTimeMs = int(time.Since(start).Milliseconds())
		return result
	}

	// Load optional hidden seed if needed
	var hiddenSeedSQL string
	if b, err := os.ReadFile(filepath.Join(graderDir, "seed_hidden.sql")); err == nil {
		hiddenSeedSQL = string(b)
	}

	totalScore := 0
	for _, crit := range spec.Criteria {
		passed, feedback := g.evaluateCriterion(ctx, slot, workerDB, crit, userSQL, protectedBefore, hiddenSeedSQL)
		critScore := 0
		if passed {
			critScore = crit.Weight
			totalScore += crit.Weight
			if feedback == "" {
				feedback = crit.PassFeedback
			}
		} else if feedback == "" {
			feedback = crit.FailFeedback
		}
		result.RubricResults = append(result.RubricResults, models.RubricResult{
			CriteriaID: crit.ID,
			Title:      crit.Title,
			TopicTag:   crit.TopicTag,
			Passed:     passed,
			Score:      critScore,
			MaxScore:   crit.Weight,
			Feedback:   feedback,
		})
	}

	result.Score = totalScore
	switch {
	case totalScore >= result.MaxScore:
		result.Status = "passed"
	case totalScore > 0:
		result.Status = "partial"
	default:
		result.Status = "failed"
	}
	result.ExecutionTimeMs = int(time.Since(start).Milliseconds())
	return result
}

func (g *SQLGrader) executeInSlot(ctx context.Context, slot sqlSlot, seedSQL, userSQL string) (models.RuntimeOutput, error) {
	workerDB, cleanup, err := g.prepareSlot(ctx, slot, seedSQL)
	if err != nil {
		return models.RuntimeOutput{}, err
	}
	defer cleanup()
	return g.runUserSQL(ctx, workerDB, userSQL)
}

func (g *SQLGrader) prepareSlot(ctx context.Context, slot sqlSlot, seedSQL string) (*sql.DB, func(), error) {
	if _, err := g.adminDB.ExecContext(ctx, fmt.Sprintf("DROP DATABASE IF EXISTS `%s`", slot.dbName)); err != nil {
		return nil, nil, err
	}
	if _, err := g.adminDB.ExecContext(ctx, fmt.Sprintf("CREATE DATABASE `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci", slot.dbName)); err != nil {
		return nil, nil, err
	}

	cleanup := func() {
		dropCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_, _ = g.adminDB.ExecContext(dropCtx, fmt.Sprintf("DROP DATABASE IF EXISTS `%s`", slot.dbName))
	}

	adminSlotDSN := g.adminDB // Use admin conn with USE `db` via single connection
	conn, err := adminSlotDSN.Conn(ctx)
	if err != nil {
		cleanup()
		return nil, nil, err
	}
	defer conn.Close()

	if _, err := conn.ExecContext(ctx, fmt.Sprintf("USE `%s`", slot.dbName)); err != nil {
		cleanup()
		return nil, nil, err
	}
	for _, stmt := range SplitSQLStatements(seedSQL) {
		if _, err := conn.ExecContext(ctx, stmt); err != nil {
			cleanup()
			return nil, nil, fmt.Errorf("seed error (%s): %w", stmt, err)
		}
	}

	workerDSN := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?multiStatements=false&parseTime=true&charset=utf8mb4&timeout=4s&readTimeout=4s&writeTimeout=4s",
		slot.workerUser, slot.workerPass, g.host, g.port, slot.dbName)
	workerDB, err := sql.Open("mysql", workerDSN)
	if err != nil {
		cleanup()
		return nil, nil, err
	}

	fullCleanup := func() {
		_ = workerDB.Close()
		cleanup()
	}
	return workerDB, fullCleanup, nil
}

func (g *SQLGrader) runUserSQL(ctx context.Context, workerDB *sql.DB, userSQL string) (models.RuntimeOutput, error) {
	var out models.RuntimeOutput
	stmts := SplitSQLStatements(userSQL)
	if len(stmts) == 0 {
		return out, fmt.Errorf("tidak ada perintah SQL yang dapat dijalankan")
	}

	conn, err := workerDB.Conn(ctx)
	if err != nil {
		return out, err
	}
	defer conn.Close()

	_, _ = conn.ExecContext(ctx, "SET SESSION MAX_EXECUTION_TIME = 2000")

	for _, stmt := range stmts {
		if looksLikeResultQuery(stmt) {
			cols, rows, err := queryRows(ctx, conn, stmt, 200)
			if err != nil {
				return out, translateMySQLError(err)
			}
			out.Columns = cols
			out.Rows = rows
		} else {
			res, err := conn.ExecContext(ctx, stmt)
			if err != nil {
				return out, translateMySQLError(err)
			}
			aff, _ := res.RowsAffected()
			out.AffectedRows += aff
		}
	}
	return out, nil
}

func (g *SQLGrader) evaluateCriterion(
	ctx context.Context,
	slot sqlSlot,
	workerDB *sql.DB,
	crit sqlCriterion,
	userSQL string,
	protectedBefore map[string][][]string,
	hiddenSeedSQL string,
) (bool, string) {
	switch crit.Type {
	case "ddl_schema":
		return g.checkDDLSchema(ctx, slot.dbName, crit)
	case "ddl_behavior":
		return g.checkDDLBehavior(ctx, workerDB, crit)
	case "dml_state":
		return g.checkDMLState(ctx, slot.dbName, crit, protectedBefore)
	case "dql_result":
		return g.checkDQLResult(ctx, slot, crit, userSQL, hiddenSeedSQL)
	default:
		return false, "Tipe kriteria evaluasi belum didukung."
	}
}

func (g *SQLGrader) checkDDLSchema(ctx context.Context, dbName string, crit sqlCriterion) (bool, string) {
	var count int
	err := g.adminDB.QueryRowContext(ctx, `
		SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES
		WHERE TABLE_SCHEMA = ? AND LOWER(TABLE_NAME) = LOWER(?)
	`, dbName, crit.Table).Scan(&count)
	if err != nil || count == 0 {
		return false, fmt.Sprintf("Tabel `%s` belum ditemukan.", crit.Table)
	}

	type colMeta struct {
		colType    string
		nullable   string
		colKey     string
		defaultVal sql.NullString
	}
	cols := map[string]colMeta{}
	rows, err := g.adminDB.QueryContext(ctx, `
		SELECT LOWER(COLUMN_NAME), LOWER(COLUMN_TYPE), IS_NULLABLE, COLUMN_KEY, COLUMN_DEFAULT
		FROM INFORMATION_SCHEMA.COLUMNS
		WHERE TABLE_SCHEMA = ? AND LOWER(TABLE_NAME) = LOWER(?)
	`, dbName, crit.Table)
	if err != nil {
		return false, "Gagal membaca struktur kolom tabel."
	}
	defer rows.Close()
	for rows.Next() {
		var name, cType, isNull, key string
		var defVal sql.NullString
		if rows.Scan(&name, &cType, &isNull, &key, &defVal) == nil {
			cols[name] = colMeta{colType: cType, nullable: isNull, colKey: key, defaultVal: defVal}
		}
	}

	for _, forb := range crit.ForbiddenColumns {
		if _, exists := cols[strings.ToLower(forb)]; exists {
			return false, fmt.Sprintf("Kolom `%s` seharusnya sudah dihapus dari tabel `%s`.", forb, crit.Table)
		}
	}

	for _, exp := range crit.ExpectedColumns {
		got, ok := cols[strings.ToLower(exp.Name)]
		if !ok {
			return false, fmt.Sprintf("Kolom `%s` belum ada di tabel `%s`.", exp.Name, crit.Table)
		}
		if exp.TypePrefix != "" && !strings.HasPrefix(got.colType, strings.ToLower(exp.TypePrefix)) {
			return false, fmt.Sprintf("Tipe data kolom `%s` adalah `%s`, seharusnya diawali `%s`.", exp.Name, got.colType, exp.TypePrefix)
		}
		if exp.Nullable != nil {
			wantNull := "NO"
			if *exp.Nullable {
				wantNull = "YES"
			}
			if got.nullable != wantNull {
				if *exp.Nullable {
					return false, fmt.Sprintf("Kolom `%s` seharusnya boleh NULL.", exp.Name)
				}
				return false, fmt.Sprintf("Kolom `%s` wajib memiliki aturan NOT NULL.", exp.Name)
			}
		}
		if exp.Key != "" && !strings.EqualFold(got.colKey, exp.Key) {
			return false, fmt.Sprintf("Kolom `%s` belum memiliki key `%s` yang sesuai.", exp.Name, exp.Key)
		}
		if exp.DefaultVal != nil {
			if !got.defaultVal.Valid || !strings.EqualFold(got.defaultVal.String, *exp.DefaultVal) {
				return false, fmt.Sprintf("Kolom `%s` seharusnya memiliki nilai DEFAULT %s.", exp.Name, *exp.DefaultVal)
			}
		}
	}

	if len(crit.ExpectedFKs) > 0 {
		fkRows, err := g.adminDB.QueryContext(ctx, `
			SELECT LOWER(kcu.COLUMN_NAME), LOWER(kcu.REFERENCED_TABLE_NAME), LOWER(kcu.REFERENCED_COLUMN_NAME), UPPER(rc.DELETE_RULE)
			FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
			JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc
			  ON rc.CONSTRAINT_SCHEMA = kcu.CONSTRAINT_SCHEMA
			 AND rc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME
			 AND rc.TABLE_NAME = kcu.TABLE_NAME
			WHERE kcu.TABLE_SCHEMA = ? AND LOWER(kcu.TABLE_NAME) = LOWER(?) AND kcu.REFERENCED_TABLE_NAME IS NOT NULL
		`, dbName, crit.Table)
		if err != nil {
			return false, "Gagal memeriksa relasi FOREIGN KEY."
		}
		defer fkRows.Close()

		type fkMeta struct {
			refTable   string
			refCol     string
			deleteRule string
		}
		foundFKs := map[string]fkMeta{}
		for fkRows.Next() {
			var col, rt, rc, dr string
			if fkRows.Scan(&col, &rt, &rc, &dr) == nil {
				foundFKs[col] = fkMeta{refTable: rt, refCol: rc, deleteRule: dr}
			}
		}

		for _, exp := range crit.ExpectedFKs {
			got, ok := foundFKs[strings.ToLower(exp.Column)]
			if !ok {
				return false, fmt.Sprintf("Relasi FOREIGN KEY pada kolom `%s` di tabel `%s` belum dibuat.", exp.Column, crit.Table)
			}
			if !strings.EqualFold(got.refTable, exp.RefTable) || !strings.EqualFold(got.refCol, exp.RefColumn) {
				return false, fmt.Sprintf("FOREIGN KEY `%s` seharusnya merujuk ke `%s(%s)`.", exp.Column, exp.RefTable, exp.RefColumn)
			}
			if exp.DeleteRule != "" && !strings.EqualFold(got.deleteRule, exp.DeleteRule) {
				return false, fmt.Sprintf("Aturan ON DELETE pada `%s` adalah `%s`, seharusnya `%s`.", exp.Column, got.deleteRule, exp.DeleteRule)
			}
		}
	}

	return true, crit.PassFeedback
}

func (g *SQLGrader) checkDDLBehavior(ctx context.Context, workerDB *sql.DB, crit sqlCriterion) (bool, string) {
	conn, err := workerDB.Conn(ctx)
	if err != nil {
		return false, "Gagal membuka koneksi uji perilaku tabel."
	}
	defer conn.Close()

	for _, s := range crit.SetupSQL {
		_, _ = conn.ExecContext(ctx, s)
	}

	for _, stmt := range crit.ValidStatements {
		if _, err := conn.ExecContext(ctx, stmt); err != nil {
			return false, fmt.Sprintf("Data valid ditolak oleh tabel Anda (%s). Periksa tipe data atau constraint yang Anda buat.", err.Error())
		}
	}

	for _, stmt := range crit.InvalidStatements {
		if _, err := conn.ExecContext(ctx, stmt); err == nil {
			return false, "Data yang seharusnya ditolak (melanggar CHECK / UNIQUE / NOT NULL / FK) ternyata berhasil masuk. Periksa constraint Anda."
		}
	}

	return true, crit.PassFeedback
}

func (g *SQLGrader) checkDMLState(ctx context.Context, dbName string, crit sqlCriterion, protectedBefore map[string][][]string) (bool, string) {
	conn, err := g.adminDB.Conn(ctx)
	if err != nil {
		return false, "Gagal memeriksa kondisi tabel."
	}
	defer conn.Close()
	if _, err := conn.ExecContext(ctx, fmt.Sprintf("USE `%s`", dbName)); err != nil {
		return false, "Gagal mengakses database uji."
	}

	// Anti-collateral check first
	for _, pt := range crit.ProtectTables {
		key := pt.Table + "|" + pt.FilterWhere
		before := protectedBefore[key]
		after, err := g.snapshotTable(ctx, dbName, pt.Table, pt.FilterWhere)
		if err != nil {
			return false, "Gagal memverifikasi data lain tidak ikut berubah."
		}
		if !reflect.DeepEqual(before, after) {
			return false, fmt.Sprintf("Data lain di tabel `%s` ikut berubah atau terhapus! Pastikan klausa WHERE Anda sudah tepat.", pt.Table)
		}
	}

	if crit.TargetCheckQuery != "" {
		_, rows, err := queryRows(ctx, conn, crit.TargetCheckQuery, 100)
		if err != nil {
			return false, "Gagal memeriksa hasil perubahan data: " + err.Error()
		}
		if crit.ExpectedMinDelta != nil && int64(len(rows)) < *crit.ExpectedMinDelta {
			return false, crit.FailFeedback
		}
		if len(crit.ExpectedTarget) > 0 {
			gotNorm := normalizeMatrix(rows)
			wantNorm := normalizeMatrix(crit.ExpectedTarget)
			if !reflect.DeepEqual(gotNorm, wantNorm) {
				return false, crit.FailFeedback
			}
		}
	}

	return true, crit.PassFeedback
}

func (g *SQLGrader) checkDQLResult(ctx context.Context, slot sqlSlot, crit sqlCriterion, userSQL, hiddenSeedSQL string) (bool, string) {
	userSelect := lastSelectStatement(userSQL)
	if userSelect == "" {
		return false, "Belum ada perintah SELECT yang dijalankan."
	}

	// Compare on primary seed
	ok, msg := g.compareSelectInCurrentSlot(ctx, slot.dbName, userSelect, crit)
	if !ok {
		return false, msg
	}

	// Optional hidden dataset re-run to prevent hardcoded output
	if crit.CheckHidden && strings.TrimSpace(hiddenSeedSQL) != "" {
		workerDB, cleanup, err := g.prepareSlot(ctx, slot, hiddenSeedSQL)
		if err != nil {
			return false, "Gagal menyiapkan dataset uji tersembunyi."
		}
		defer cleanup()

		// Verify user SQL runs cleanly on hidden dataset
		if _, err := g.runUserSQL(ctx, workerDB, userSelect); err != nil {
			return false, "Query gagal saat diuji pada dataset tambahan."
		}
		okHidden, _ := g.compareSelectInCurrentSlot(ctx, slot.dbName, userSelect, crit)
		if !okHidden {
			return false, "Query cocok pada data contoh, tetapi hasilnya salah saat diuji pada dataset berbeda (hindari hardcode nilai)."
		}
	}

	return true, crit.PassFeedback
}

func (g *SQLGrader) compareSelectInCurrentSlot(ctx context.Context, dbName, userSelect string, crit sqlCriterion) (bool, string) {
	conn, err := g.adminDB.Conn(ctx)
	if err != nil {
		return false, "Gagal membuka koneksi pembanding."
	}
	defer conn.Close()
	if _, err := conn.ExecContext(ctx, fmt.Sprintf("USE `%s`", dbName)); err != nil {
		return false, "Gagal memilih database uji."
	}

	gotCols, gotRows, err := queryRows(ctx, conn, userSelect, 500)
	if err != nil {
		return false, translateMySQLError(err).Error()
	}
	wantCols, wantRows, err := queryRows(ctx, conn, crit.ReferenceQuery, 500)
	if err != nil {
		return false, "Gagal menjalankan query referensi."
	}

	if len(gotCols) != len(wantCols) {
		return false, fmt.Sprintf("Jumlah kolom hasil query Anda adalah %d, seharusnya %d kolom.", len(gotCols), len(wantCols))
	}

	if crit.StrictColumnNames {
		for i := range wantCols {
			if !strings.EqualFold(gotCols[i], wantCols[i]) {
				return false, fmt.Sprintf("Nama/alias kolom ke-%d adalah `%s`, seharusnya `%s`.", i+1, gotCols[i], wantCols[i])
			}
		}
	}

	if len(gotRows) != len(wantRows) {
		return false, fmt.Sprintf("Jumlah baris hasil query Anda adalah %d, seharusnya %d baris.", len(gotRows), len(wantRows))
	}

	gotStr := normalizeMatrix(gotRows)
	wantStr := normalizeMatrix(wantRows)

	if !crit.StrictOrder {
		sortMatrix(gotStr)
		sortMatrix(wantStr)
	}

	for r := range wantStr {
		for c := range wantStr[r] {
			if !valuesEqual(gotStr[r][c], wantStr[r][c], crit.FloatTolerance) {
				if crit.StrictOrder {
					return false, fmt.Sprintf("Nilai atau urutan pada baris ke-%d belum sesuai. Periksa kondisi WHERE atau ORDER BY Anda.", r+1)
				}
				return false, crit.FailFeedback
			}
		}
	}
	return true, crit.PassFeedback
}

func (g *SQLGrader) snapshotTable(ctx context.Context, dbName, table, filterWhere string) ([][]string, error) {
	conn, err := g.adminDB.Conn(ctx)
	if err != nil {
		return nil, err
	}
	defer conn.Close()
	if _, err := conn.ExecContext(ctx, fmt.Sprintf("USE `%s`", dbName)); err != nil {
		return nil, err
	}
	q := fmt.Sprintf("SELECT * FROM `%s`", table)
	if strings.TrimSpace(filterWhere) != "" {
		q += " WHERE " + filterWhere
	}
	_, rows, err := queryRows(ctx, conn, q, 500)
	if err != nil {
		return nil, err
	}
	mat := normalizeMatrix(rows)
	sortMatrix(mat)
	return mat, nil
}

func queryRows(ctx context.Context, conn *sql.Conn, query string, maxRows int) ([]string, [][]any, error) {
	rows, err := conn.QueryContext(ctx, query)
	if err != nil {
		return nil, nil, err
	}
	defer rows.Close()

	cols, err := rows.Columns()
	if err != nil {
		return nil, nil, err
	}

	resultRows := make([][]any, 0)
	for rows.Next() {
		if len(resultRows) >= maxRows {
			break
		}
		vals := make([]any, len(cols))
		ptrs := make([]any, len(cols))
		for i := range vals {
			ptrs[i] = &vals[i]
		}
		if err := rows.Scan(ptrs...); err != nil {
			return nil, nil, err
		}
		rowOut := make([]any, len(cols))
		for i, v := range vals {
			switch t := v.(type) {
			case []byte:
				rowOut[i] = string(t)
			case time.Time:
				rowOut[i] = t.Format("2006-01-02 15:04:05")
			default:
				rowOut[i] = t
			}
		}
		resultRows = append(resultRows, rowOut)
	}
	return cols, resultRows, rows.Err()
}

func normalizeMatrix(rows [][]any) [][]string {
	out := make([][]string, len(rows))
	for i, row := range rows {
		out[i] = make([]string, len(row))
		for j, cell := range row {
			if cell == nil {
				out[i][j] = "<NULL>"
				continue
			}
			out[i][j] = strings.TrimSpace(fmt.Sprintf("%v", cell))
		}
	}
	return out
}

func sortMatrix(m [][]string) {
	sort.Slice(m, func(i, j int) bool {
		return strings.Join(m[i], "|") < strings.Join(m[j], "|")
	})
}

func valuesEqual(a, b string, tol float64) bool {
	if a == b {
		return true
	}
	if tol > 0 {
		fa, erra := strconv.ParseFloat(a, 64)
		fb, errb := strconv.ParseFloat(b, 64)
		if erra == nil && errb == nil {
			return math.Abs(fa-fb) <= tol
		}
	}
	return false
}

func looksLikeResultQuery(stmt string) bool {
	upper := strings.ToUpper(strings.TrimSpace(stmt))
	return strings.HasPrefix(upper, "SELECT") ||
		strings.HasPrefix(upper, "SHOW") ||
		strings.HasPrefix(upper, "DESCRIBE") ||
		strings.HasPrefix(upper, "DESC ") ||
		strings.HasPrefix(upper, "WITH") ||
		strings.HasPrefix(upper, "EXPLAIN")
}

func lastSelectStatement(sqlText string) string {
	stmts := SplitSQLStatements(sqlText)
	for i := len(stmts) - 1; i >= 0; i-- {
		if looksLikeResultQuery(stmts[i]) {
			return stmts[i]
		}
	}
	return ""
}

func translateMySQLError(err error) error {
	if err == nil {
		return nil
	}
	msg := err.Error()
	return fmt.Errorf("Perintah SQL gagal dijalankan: %s", msg)
}

func randomHex(nBytes int) string {
	b := make([]byte, nBytes)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}
