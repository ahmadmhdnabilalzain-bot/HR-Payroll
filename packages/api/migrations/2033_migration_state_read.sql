-- The API reads which migrations are applied at start, to refuse a
-- database that is behind the code (a serve-only start never migrates).
-- Names only: nothing else in the bookkeeping table is needed.
GRANT SELECT (name) ON schema_migrations TO payroll_app;
