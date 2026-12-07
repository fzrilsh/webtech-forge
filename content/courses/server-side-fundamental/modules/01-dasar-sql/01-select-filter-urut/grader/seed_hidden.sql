CREATE TABLE books (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(60) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    published_year INT NOT NULL
);

INSERT INTO books (title, category, stock, published_year) VALUES
('Algoritma Praktis', 'Pemrograman', 3, 2022),
('REST API Bersih', 'Pemrograman', 15, 2025),
('Keamanan HTTP', 'Jaringan', 7, 2024),
('Laravel Dasar', 'Pemrograman', 0, 2023),
('Struktur Data Mudah', 'Pemrograman', 7, 2024);
