CREATE TABLE members (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL
);

CREATE TABLE books (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(150) NOT NULL
);

INSERT INTO members (id, name) VALUES (1, 'Andi'), (2, 'Bela');
INSERT INTO books (id, title) VALUES (10, 'Dasar SQL'), (11, 'Belajar HTTP');
