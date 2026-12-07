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

INSERT INTO customers VALUES (1, 'Andi'), (2, 'Bela'), (3, 'Candra');
INSERT INTO products VALUES (10, 'Buku SQL', 50000), (11, 'Kamus Web', 75000);
INSERT INTO orders VALUES
(101, 1, 10, 2, 'paid'),
(102, 1, 11, 1, 'paid'),
(103, 2, 11, 3, 'cancelled'),
(104, 2, 10, 1, 'paid'),
(105, 3, 11, 4, 'paid');
