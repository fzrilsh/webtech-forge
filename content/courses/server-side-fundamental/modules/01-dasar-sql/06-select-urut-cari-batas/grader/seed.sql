CREATE TABLE products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(60) NOT NULL,
    price INT NOT NULL,
    stock INT NOT NULL
);

INSERT INTO products (id, name, category, price, stock) VALUES
(1, 'Buku Panduan SQL', 'Buku', 65000, 10),
(2, 'Buku Catatan Saku', 'Alat Tulis', 18000, 40),
(3, 'Buku Pintar Laravel', 'Buku', 95000, 5),
(4, 'Pulpen Gel', 'Alat Tulis', 35000, 20),
(5, 'Buku Dasar Web', 'Buku', 45000, 12),
(6, 'Buku Kamus HTML', 'Buku', 55000, 7),
(7, 'Buku Referensi Lengkap', 'Buku', 140000, 2);
