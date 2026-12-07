CREATE TABLE products (
    id INT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(60) NOT NULL,
    price INT NOT NULL
);

INSERT INTO products VALUES
(1, 'Buku Pemrograman', 'Buku', 75000),
(2, 'Pulpen Gel', 'Alat Tulis', 5000),
(3, 'Mouse Kabel', 'Elektronik', 85000),
(4, 'Penggaris Besi', 'Alat Tulis', 12000);
