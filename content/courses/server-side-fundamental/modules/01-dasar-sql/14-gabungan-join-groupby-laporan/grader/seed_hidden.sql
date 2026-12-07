CREATE TABLE customers (
    id INT PRIMARY KEY,
    name VARCHAR(120) NOT NULL
);

CREATE TABLE products (
    id INT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    price INT NOT NULL
);

CREATE TABLE orders (
    id INT PRIMARY KEY,
    customer_id INT NOT NULL,
    product_id INT NOT NULL,
    qty INT NOT NULL,
    status VARCHAR(20) NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);

INSERT INTO customers VALUES (1, 'Dewi'), (2, 'Eko');
INSERT INTO products VALUES (20, 'Paket Belajar', 80000);
INSERT INTO orders VALUES
(201, 1, 20, 2, 'paid'),
(202, 2, 20, 1, 'paid'),
(203, 2, 20, 5, 'cancelled');
