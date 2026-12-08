CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(120) NOT NULL,
    email           VARCHAR(180) NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    role            VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'mentor', 'admin')),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invite_codes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(64) NOT NULL UNIQUE,
    label           VARCHAR(160) NOT NULL DEFAULT '',
    max_uses        INT NOT NULL DEFAULT 0,
    used_count      INT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    expires_at      TIMESTAMPTZ,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash      VARCHAR(128) NOT NULL UNIQUE,
    expires_at      TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS courses (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                VARCHAR(100) NOT NULL UNIQUE,
    title               VARCHAR(180) NOT NULL,
    description         TEXT NOT NULL,
    is_published        BOOLEAN NOT NULL DEFAULT FALSE,
    sandbox_providers   JSONB NOT NULL DEFAULT '[]'::jsonb,
    order_index         INT NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS modules (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id           UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    slug                VARCHAR(100) NOT NULL,
    title               VARCHAR(180) NOT NULL,
    description         TEXT NOT NULL DEFAULT '',
    companion_sandbox   VARCHAR(60),
    order_index         INT NOT NULL DEFAULT 0,
    UNIQUE (course_id, slug)
);

CREATE TABLE IF NOT EXISTS challenges (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id           UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    slug                VARCHAR(100) NOT NULL,
    title               VARCHAR(180) NOT NULL,
    summary             TEXT NOT NULL DEFAULT '',
    difficulty          VARCHAR(20) NOT NULL DEFAULT 'basic' CHECK (difficulty IN ('basic', 'intermediate', 'advanced')),
    topic_tags          JSONB NOT NULL DEFAULT '[]'::jsonb,
    instruction_md      TEXT NOT NULL,
    workspace_type      VARCHAR(50) NOT NULL,
    evaluator_type      VARCHAR(50) NOT NULL,
    execution_plane     VARCHAR(10) NOT NULL DEFAULT 'server' CHECK (execution_plane IN ('server', 'client')),
    requires_sandbox    VARCHAR(60),
    editable_files      JSONB NOT NULL DEFAULT '[]'::jsonb,
    starter_files       JSONB NOT NULL DEFAULT '{}'::jsonb,
    reference_files     JSONB NOT NULL DEFAULT '{}'::jsonb,
    editor_hints        JSONB NOT NULL DEFAULT '{}'::jsonb,
    grader_config       JSONB NOT NULL DEFAULT '{}'::jsonb,
    max_score           INT NOT NULL DEFAULT 100,
    order_index         INT NOT NULL DEFAULT 0,
    UNIQUE (module_id, slug)
);

CREATE TABLE IF NOT EXISTS user_drafts (
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    challenge_id        UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    files               JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, challenge_id)
);

CREATE TABLE IF NOT EXISTS submissions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    challenge_id        UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
    evaluator_type      VARCHAR(50) NOT NULL,
    submitted_files     JSONB NOT NULL,
    status              VARCHAR(20) NOT NULL CHECK (status IN ('queued', 'running', 'passed', 'partial', 'failed', 'error', 'timeout')),
    score               INT NOT NULL DEFAULT 0,
    max_score           INT NOT NULL DEFAULT 100,
    rubric_results      JSONB NOT NULL DEFAULT '[]'::jsonb,
    runtime_output      JSONB NOT NULL DEFAULT '{}'::jsonb,
    execution_time_ms   INT NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submissions_user_challenge ON submissions (user_id, challenge_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_user_created ON submissions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_sandboxes (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_type           VARCHAR(60) NOT NULL,
    resource_identifier     VARCHAR(120) NOT NULL UNIQUE,
    db_username             VARCHAR(80) NOT NULL,
    credentials_encrypted   TEXT NOT NULL,
    status                  VARCHAR(20) NOT NULL CHECK (status IN ('active', 'deleting', 'deleted')),
    size_bytes              BIGINT NOT NULL DEFAULT 0,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_accessed_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_sandbox_per_user
    ON user_sandboxes (user_id, provider_type)
    WHERE status = 'active';

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_code_id UUID REFERENCES invite_codes(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_users_invite_code_id ON users (invite_code_id);
