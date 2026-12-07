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

INSERT INTO categories VALUES (1, 'Pemrograman'), (2, 'Basis Data'), (3, 'Jaringan');
INSERT INTO books VALUES
(101, 1, 'Dasar PHP', 5),
(102, 2, 'Belajar MySQL', 0),
(103, 2, 'Desain Skema SQL', 7),
(104, 3, 'Pengantar HTTP', 4);
