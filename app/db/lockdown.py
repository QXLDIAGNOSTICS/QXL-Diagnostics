"""Keep the database's ``public`` schema closed to Supabase's Data API.

The backend is the only client of these tables. It connects as their owner
(``postgres``, which also has BYPASSRLS), so row-level security never
applies to it, and it decides in code who may see what: patients their own
records, staff by role.

Supabase also publishes every ``public`` table through its REST/GraphQL API
to the ``anon`` and ``authenticated`` roles, with full rights by default.
Nothing of ours uses that API, so here every table gets row-level security
with no policies (those roles get no rows) and loses those roles' grants.

``LOCK_PUBLIC_SCHEMA`` is safe to run any number of times and only touches
tables that need it. It runs in migration 0032 and again after every
``alembic upgrade`` (alembic/env.py), so tables added later are covered.
Databases without those roles (local Postgres) only get row-level security.
"""

LOCK_PUBLIC_SCHEMA = """
DO $$
DECLARE
    t regclass;
    api_roles boolean := EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
                     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated');
BEGIN
    FOR t IN
        SELECT c.oid::regclass FROM pg_class c
        WHERE c.relnamespace = 'public'::regnamespace
          AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity
    LOOP
        EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', t);
    END LOOP;

    IF NOT api_roles THEN
        RETURN;
    END IF;

    FOR t IN
        SELECT c.oid::regclass FROM pg_class c
        WHERE c.relnamespace = 'public'::regnamespace
          AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
          AND (has_table_privilege('anon', c.oid,
                   'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
               OR has_table_privilege('authenticated', c.oid,
                   'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER'))
    LOOP
        EXECUTE format('REVOKE ALL ON TABLE %s FROM anon, authenticated', t);
    END LOOP;

    FOR t IN
        SELECT c.oid::regclass FROM pg_class c
        WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'S'
          AND (has_sequence_privilege('anon', c.oid, 'USAGE, SELECT, UPDATE')
               OR has_sequence_privilege('authenticated', c.oid, 'USAGE, SELECT, UPDATE'))
    LOOP
        EXECUTE format('REVOKE ALL ON SEQUENCE %s FROM anon, authenticated', t);
    END LOOP;
END
$$;
"""

# New tables and sequences this role creates in public no longer come with
# grants to the API roles (Supabase's default privileges give them all).
CLOSE_DEFAULT_GRANTS = """
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
       AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
    END IF;
END
$$;
"""
