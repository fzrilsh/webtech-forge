CREATE TABLE products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(60) NOT NULL,
    price INT NOT NULL,
    stock INT NOT NULL
);

INSERT INTO products (id, name, category, price, stock) VALUES
(1, 'Buku Latihan A', 'Buku', 30000, 5),
(2, 'Buku Latihan B', 'Buku', 100000, 3),
(3, 'Buku Latihan C', 'Buku', 75000, 8),
(4, 'Buku Latihan D', 'Buku', 50000, 4),
(5, 'Majalah Teknologi', 'Majalah', 40000, 6);
