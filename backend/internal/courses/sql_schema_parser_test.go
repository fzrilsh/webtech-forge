package courses

import "testing"

func TestExtractSQLSchema(t *testing.T) {
	seed := `
CREATE TABLE categories (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL
);

CREATE TABLE books (
  id INT PRIMARY KEY AUTO_INCREMENT,
  category_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);
`
	tables := ExtractSQLSchema(seed)
	if len(tables) != 2 {
		t.Fatalf("expected 2 tables, got %d", len(tables))
	}
	if tables[0].Name != "categories" || len(tables[0].Columns) != 2 {
		t.Fatalf("unexpected first table: %#v", tables[0])
	}
	if tables[1].Name != "books" || len(tables[1].Columns) != 4 {
		t.Fatalf("unexpected second table: %#v", tables[1])
	}
}
