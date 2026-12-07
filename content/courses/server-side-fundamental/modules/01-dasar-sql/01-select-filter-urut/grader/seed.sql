CREATE TABLE books (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(60) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    published_year INT NOT NULL
);

INSERT INTO books (title, category, stock, published_year) VALUES
('Dasar Logika Pemrograman', 'Pemrograman', 5, 2023),
('Belajar SQL dari Nol', 'Pemrograman', 12, 2024),
('Panduan Jaringan LAN', 'Jaringan', 8, 2022),
('PHP Modern untuk Pemula', 'Pemrograman', 0, 2021),
('Antarmuka Web Nyaman', 'Desain', 4, 2024),
('Dasar React Komponen', 'Pemrograman', 9, 2025);
