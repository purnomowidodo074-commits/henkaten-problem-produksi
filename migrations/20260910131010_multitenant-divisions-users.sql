-- Multi-tenant: divisions + app_users, scope problems & settings_options per division.
-- No BEGIN/COMMIT: InsForge wraps each migration in a transaction.

-- ── divisions ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS divisions (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  "isDefault" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- At most one default division.
CREATE UNIQUE INDEX IF NOT EXISTS divisions_one_default
  ON divisions (("isDefault")) WHERE "isDefault";

-- Seed the incumbent division as default.
INSERT INTO divisions (name, slug, "isDefault")
VALUES ('Casting', 'casting', TRUE)
ON CONFLICT (slug) DO NOTHING;

-- ── app_users ────────────────────────────────────────────────────────────────
-- Named app_users, not users, to avoid confusion with InsForge's auth.users.
CREATE TABLE IF NOT EXISTS app_users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'operator')),
  "divisionId" INTEGER NOT NULL REFERENCES divisions(id) ON DELETE CASCADE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS app_users_division_idx ON app_users ("divisionId");

-- ── problems.divisionId ──────────────────────────────────────────────────────
ALTER TABLE problems ADD COLUMN IF NOT EXISTS "divisionId" INTEGER REFERENCES divisions(id);
UPDATE problems
  SET "divisionId" = (SELECT id FROM divisions WHERE slug = 'casting')
  WHERE "divisionId" IS NULL;
ALTER TABLE problems ALTER COLUMN "divisionId" SET NOT NULL;
CREATE INDEX IF NOT EXISTS problems_division_idx ON problems ("divisionId");

-- ── settings_options.divisionId ──────────────────────────────────────────────
ALTER TABLE settings_options ADD COLUMN IF NOT EXISTS "divisionId" INTEGER REFERENCES divisions(id);
UPDATE settings_options
  SET "divisionId" = (SELECT id FROM divisions WHERE slug = 'casting')
  WHERE "divisionId" IS NULL;
ALTER TABLE settings_options ALTER COLUMN "divisionId" SET NOT NULL;
ALTER TABLE settings_options DROP CONSTRAINT IF EXISTS settings_options_type_value_key;
ALTER TABLE settings_options
  ADD CONSTRAINT settings_options_division_type_value_key UNIQUE ("divisionId", type, value);
CREATE INDEX IF NOT EXISTS settings_options_division_idx ON settings_options ("divisionId");
