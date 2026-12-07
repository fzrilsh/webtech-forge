CREATE TABLE users (
    id INT PRIMARY KEY,
    name VARCHAR(120) NOT NULL
);

CREATE TABLE projects (
    id INT PRIMARY KEY,
    name VARCHAR(120) NOT NULL
);

CREATE TABLE tasks (
    id INT PRIMARY KEY,
    project_id INT NOT NULL,
    creator_id INT NOT NULL,
    assignee_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    status VARCHAR(20) NOT NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id),
    FOREIGN KEY (creator_id) REFERENCES users(id),
    FOREIGN KEY (assignee_id) REFERENCES users(id)
);

INSERT INTO users VALUES (1, 'Andi'), (2, 'Bela'), (3, 'Candra');
INSERT INTO projects VALUES (10, 'Portal Sekolah'), (11, 'Katalog Perpustakaan');
INSERT INTO tasks VALUES
(101, 10, 1, 2, 'Buat Halaman Login', 'in_progress'),
(102, 10, 1, 3, 'Setup Database', 'done'),
(103, 11, 2, 3, 'Buat API Buku', 'todo');
