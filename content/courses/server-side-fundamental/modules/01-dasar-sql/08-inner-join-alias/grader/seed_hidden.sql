CREATE TABLE categories (
    id INT PRIMARY KEY,
    name VARCHAR(80) NOT NULL
);

CREATE TABLE books (
    id INT PRIMARY KEY,
    category_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    stock INT NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

INSERT INTO categories VALUES (10, 'Frontend'), (11, 'Backend');
INSERT INTO books VALUES
(201, 10, 'HTML Semantik', 3),
(202, 11, 'REST API Bersih', 0),
(203, 11, 'Laravel Dasar', 9);
