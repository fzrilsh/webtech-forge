-- Hubungkan tasks (t) dengan projects (p), users (creator), dan users (assignee)
SELECT
    t.id AS task_id,
    t.title AS task_title,
    p.name AS project_name,
    creator.name AS creator_name,
    assignee.name AS assignee_name
FROM tasks t
-- Lanjutkan 3 INNER JOIN, WHERE, dan ORDER BY di bawah ini:
;
