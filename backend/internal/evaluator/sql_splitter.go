package evaluator

import "strings"

// SplitSQLStatements splits raw SQL into individual executable statements while
// preserving string literals, backticks, comments, and DELIMITER blocks.
func SplitSQLStatements(sqlText string) []string {
	var statements []string
	var buf strings.Builder

	delimiter := ";"
	inSingle := false
	inDouble := false
	inBacktick := false
	inLineComment := false
	inBlockComment := false

	n := len(sqlText)
	for i := 0; i < n; i++ {
		c := sqlText[i]

		if inLineComment {
			if c == '\n' {
				inLineComment = false
				buf.WriteByte(c)
			}
			continue
		}

		if inBlockComment {
			if c == '*' && i+1 < n && sqlText[i+1] == '/' {
				inBlockComment = false
				i++
			}
			continue
		}

		if !inSingle && !inDouble && !inBacktick {
			// Check line comments (-- or #)
			if c == '#' {
				inLineComment = true
				continue
			}
			if c == '-' && i+1 < n && sqlText[i+1] == '-' && (i+2 == n || sqlText[i+2] == ' ' || sqlText[i+2] == '\t' || sqlText[i+2] == '\r' || sqlText[i+2] == '\n') {
				inLineComment = true
				i++
				continue
			}
			// Check block comments /* ... */
			if c == '/' && i+1 < n && sqlText[i+1] == '*' {
				inBlockComment = true
				i++
				continue
			}

			// Handle DELIMITER directive at start of a trimmed buffer/line
			if strings.TrimSpace(buf.String()) == "" && len(sqlText)-i >= 9 && strings.EqualFold(sqlText[i:i+9], "DELIMITER") {
				rest := sqlText[i+9:]
				if len(rest) > 0 && (rest[0] == ' ' || rest[0] == '\t') {
					lineEnd := strings.IndexByte(rest, '\n')
					var line string
					if lineEnd == -1 {
						line = rest
						i = n
					} else {
						line = rest[:lineEnd]
						i += 9 + lineEnd
					}
					newDelim := strings.TrimSpace(strings.TrimSuffix(line, "\r"))
					if newDelim != "" {
						delimiter = newDelim
					}
					continue
				}
			}

			if delimiter != "" && strings.HasPrefix(sqlText[i:], delimiter) {
				stmt := strings.TrimSpace(buf.String())
				if stmt != "" {
					statements = append(statements, stmt)
				}
				buf.Reset()
				i += len(delimiter) - 1
				continue
			}
		}

		if c == '\'' && !inDouble && !inBacktick {
			if inSingle && i+1 < n && sqlText[i+1] == '\'' {
				buf.WriteByte(c)
				buf.WriteByte(sqlText[i+1])
				i++
				continue
			}
			if !isEscaped(sqlText, i) {
				inSingle = !inSingle
			}
		} else if c == '"' && !inSingle && !inBacktick {
			if !isEscaped(sqlText, i) {
				inDouble = !inDouble
			}
		} else if c == '`' && !inSingle && !inDouble {
			inBacktick = !inBacktick
		}

		buf.WriteByte(c)
	}

	if tail := strings.TrimSpace(buf.String()); tail != "" {
		statements = append(statements, tail)
	}

	return statements
}

func isEscaped(s string, idx int) bool {
	backslashes := 0
	for j := idx - 1; j >= 0 && s[j] == '\\'; j-- {
		backslashes++
	}
	return backslashes%2 == 1
}
