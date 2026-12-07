CREATE TABLE articles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(60) NULL,
    slug VARCHAR(120) NOT NULL,
    legacy_note VARCHAR(255) NULL
);

INSERT INTO articles (title, slug, legacy_note) VALUES
('Pengenalan Web', 'pengenalan-web', 'catatan lama');
