CREATE TABLE members (
    id INT PRIMARY KEY,
    name VARCHAR(120) NOT NULL
);

CREATE TABLE books (
    id INT PRIMARY KEY,
    title VARCHAR(150) NOT NULL
);

CREATE TABLE loans (
    id INT PRIMARY KEY,
    member_id INT NOT NULL,
    book_id INT NOT NULL,
    status VARCHAR(20) NOT NULL,
    FOREIGN KEY (member_id) REFERENCES members(id),
    FOREIGN KEY (book_id) REFERENCES books(id)
);

INSERT INTO members VALUES (1, 'Dewi'), (2, 'Eko');
INSERT INTO books VALUES (20, 'React Dasar'), (21, 'MySQL Lanjut');
INSERT INTO loans VALUES
(201, 2, 21, 'borrowed'),
(202, 1, 20, 'returned'),
(203, 1, 21, 'borrowed');
