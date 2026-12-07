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

INSERT INTO users VALUES (1, 'Dewi'), (2, 'Eko');
INSERT INTO projects VALUES (20, 'Kasir Kantin');
INSERT INTO tasks VALUES
(201, 20, 1, 2, 'Hitung Total Belanja', 'todo'),
(202, 20, 2, 1, 'Cetak Struk', 'done');
