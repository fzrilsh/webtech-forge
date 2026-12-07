CREATE TABLE categories (
    id INT PRIMARY KEY,
    name VARCHAR(80) NOT NULL
);

CREATE TABLE products (
    id INT PRIMARY KEY,
    category_id INT NOT NULL,
    name VARCHAR(120) NOT NULL,
    stock INT NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

INSERT INTO categories VALUES (1, 'Minuman'), (2, 'Makanan');
INSERT INTO products VALUES (20, 2, 'Roti Gandum', 8);
