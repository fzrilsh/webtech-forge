package evaluator

import "testing"

func TestSplitSQLStatements(t *testing.T) {
	input := `
-- Comment line with ; semicolon
CREATE TABLE books (
  id INT PRIMARY KEY,
  title VARCHAR(100) DEFAULT 'Hello; World'
);
/* multi
   line; comment */
INSERT INTO books VALUES (1, 'A; B');
`
	stmts := SplitSQLStatements(input)
	if len(stmts) != 2 {
		t.Fatalf("expected 2 statements, got %d: %#v", len(stmts), stmts)
	}
}

func TestSplitSQLWithDelimiter(t *testing.T) {
	input := `
DELIMITER $$
CREATE PROCEDURE hello()
BEGIN
  SELECT 1;
  SELECT 2;
END$$
DELIMITER ;
SELECT 3;
`
	stmts := SplitSQLStatements(input)
	if len(stmts) != 2 {
		t.Fatalf("expected 2 statements with DELIMITER, got %d: %#v", len(stmts), stmts)
	}
}
