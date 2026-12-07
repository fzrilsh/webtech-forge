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

INSERT INTO members VALUES (1, 'Andi'), (2, 'Bela'), (3, 'Candra');
INSERT INTO books VALUES (10, 'Dasar SQL'), (11, 'Belajar HTTP'), (12, 'Laravel API');
INSERT INTO loans VALUES
(101, 1, 10, 'borrowed'),
(102, 2, 11, 'returned'),
(103, 3, 12, 'borrowed'),
(104, 1, 11, 'borrowed');
