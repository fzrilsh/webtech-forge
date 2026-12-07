CREATE TABLE sales (
    id INT PRIMARY KEY AUTO_INCREMENT,
    category VARCHAR(60) NOT NULL,
    qty INT NOT NULL,
    total_amount INT NOT NULL
);

INSERT INTO sales (category, qty, total_amount) VALUES
('Buku', 2, 80000),
('Buku', 1, 45000),
('Alat Tulis', 5, 50000),
('Elektronik', 1, 250000),
('Alat Tulis', 2, 20000),
('Elektronik', 2, 150000);
