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

INSERT INTO categories VALUES (1, 'Buku'), (2, 'Alat Tulis'), (3, 'Aksesoris');
INSERT INTO products VALUES
(10, 1, 'Buku SQL', 5),
(11, 1, 'Buku PHP', 3),
(12, 2, 'Pulpen', 12);
