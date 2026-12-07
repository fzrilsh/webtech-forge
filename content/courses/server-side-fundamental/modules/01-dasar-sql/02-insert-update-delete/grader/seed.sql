CREATE TABLE members (
    id INT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'active'
);

INSERT INTO members (id, name, email, status) VALUES
(1, 'Budi Santoso', 'budi@sekolah.id', 'active'),
(2, 'Rina Wijaya', 'rina@sekolah.id', 'inactive'),
(3, 'Dodi Pratama', 'dodi@sekolah.id', 'inactive'),
(5, 'Fajar Nugroho', 'fajar@sekolah.id', 'inactive');
