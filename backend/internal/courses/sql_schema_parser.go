package courses

import (
	"regexp"
	"strings"
)

type SchemaTable struct {
	Name    string   `json:"name"`
	Columns []string `json:"columns"`
}

var createTableRe = regexp.MustCompile(`(?is)CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?` + "`?" + `([a-zA-Z_][a-zA-Z0-9_]*)` + "`?" + `\s*\((.*?)\)\s*;`)

// ExtractSQLSchema parses CREATE TABLE statements from seed.sql so Monaco
// can offer accurate table & column autocomplete without duplicating metadata.
func ExtractSQLSchema(seedSQL string) []SchemaTable {
	matches := createTableRe.FindAllStringSubmatch(seedSQL, -1)
	if len(matches) == 0 {
		return nil
	}

	tables := make([]SchemaTable, 0, len(matches))
	for _, m := range matches {
		tableName := m[1]
		body := m[2]
		cols := parseColumnNames(body)
		if len(cols) > 0 {
			tables = append(tables, SchemaTable{
				Name:    tableName,
				Columns: cols,
			})
		}
	}
	return tables
}

func parseColumnNames(body string) []string {
	parts := splitTopLevelCommas(body)
	cols := make([]string, 0, len(parts))
	for _, part := range parts {
		trimmed := strings.TrimSpace(part)
		if trimmed == "" {
			continue
		}
		upper := strings.ToUpper(trimmed)
		if strings.HasPrefix(upper, "PRIMARY KEY") ||
			strings.HasPrefix(upper, "FOREIGN KEY") ||
			strings.HasPrefix(upper, "UNIQUE") ||
			strings.HasPrefix(upper, "CONSTRAINT") ||
			strings.HasPrefix(upper, "CHECK") ||
			strings.HasPrefix(upper, "INDEX") ||
			strings.HasPrefix(upper, "KEY ") {
			continue
		}
		fields := strings.Fields(trimmed)
		if len(fields) == 0 {
			continue
		}
		col := strings.Trim(fields[0], "`\"")
		if col != "" {
			cols = append(cols, col)
		}
	}
	return cols
}

func splitTopLevelCommas(s string) []string {
	var out []string
	depth := 0
	inSingle := false
	inDouble := false
	start := 0
	for i := 0; i < len(s); i++ {
		c := s[i]
		if c == '\'' && !inDouble {
			inSingle = !inSingle
		} else if c == '"' && !inSingle {
			inDouble = !inDouble
		} else if !inSingle && !inDouble {
			switch c {
			case '(':
				depth++
			case ')':
				if depth > 0 {
					depth--
				}
			case ',':
				if depth == 0 {
					out = append(out, s[start:i])
					start = i + 1
				}
			}
		}
	}
	if start < len(s) {
		out = append(out, s[start:])
	}
	return out
}
