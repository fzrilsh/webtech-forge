CREATE TABLE books (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(60) NOT NULL,
    stock INT NOT NULL,
    price INT NOT NULL
);

INSERT INTO books (id, title, category, stock, price) VALUES
(1, 'Logika Dasar', 'Pemrograman', 5, 45000),
(2, 'Desain Jaringan', 'Jaringan', 8, 60000),
(3, 'MySQL Pemula', 'Basis Data', 4, 55000),
(4, 'PHP Lanjut', 'Pemrograman', 0, 70000),
(5, 'Belajar PostgreSQL', 'Basis Data', 6, 65000);
