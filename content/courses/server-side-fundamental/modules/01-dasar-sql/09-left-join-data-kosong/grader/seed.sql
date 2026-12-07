CREATE TABLE members (
    id INT PRIMARY KEY,
    name VARCHAR(120) NOT NULL
);

CREATE TABLE loans (
    id INT PRIMARY KEY,
    member_id INT NOT NULL,
    book_title VARCHAR(120) NOT NULL,
    FOREIGN KEY (member_id) REFERENCES members(id)
);

INSERT INTO members VALUES (1, 'Andi'), (2, 'Bela'), (3, 'Candra'), (4, 'Dewi');
INSERT INTO loans VALUES (10, 1, 'Dasar SQL'), (11, 3, 'HTTP Dasar'), (12, 1, 'Laravel API');
