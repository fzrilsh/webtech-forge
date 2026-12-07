CREATE TABLE books (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(60) NOT NULL,
    stock INT NOT NULL,
    price INT NOT NULL
);

INSERT INTO books (id, title, category, stock, price) VALUES
(10, 'Algoritma Sederhana', 'Pemrograman', 2, 40000),
(11, 'Keamanan Sistem', 'Jaringan', 9, 80000),
(12, 'Relasi Basis Data', 'Basis Data', 0, 50000),
(13, 'SQL Praktis', 'Basis Data', 3, 52000);
