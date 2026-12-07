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

INSERT INTO members VALUES (5, 'Eko'), (6, 'Fitri'), (7, 'Gina');
INSERT INTO loans VALUES (20, 6, 'React Dasar');
