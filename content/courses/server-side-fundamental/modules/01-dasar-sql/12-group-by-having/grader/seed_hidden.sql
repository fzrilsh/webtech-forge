CREATE TABLE sales (
    id INT PRIMARY KEY AUTO_INCREMENT,
    category VARCHAR(60) NOT NULL,
    qty INT NOT NULL,
    total_amount INT NOT NULL
);

INSERT INTO sales (category, qty, total_amount) VALUES
('Minuman', 10, 60000),
('Makanan', 4, 120000),
('Snack', 3, 45000),
('Snack', 5, 75000);
