-- Plan 17 Task 5: intranet news, pages (versioned), directory
-- preferences and intranet settings.

CREATE TABLE intranet_posts (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  title text NOT NULL,
  title_ar text,
  body text NOT NULL,
  body_ar text,
  audience jsonb NOT NULL,
  pinned boolean NOT NULL,
  status text NOT NULL CHECK (status IN ('draft', 'published',
    'withdrawn')),
  author_user_id uuid NOT NULL,
  proposal_id uuid,
  published_at timestamptz,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);

CREATE TABLE intranet_pages (
  id uuid PRIMARY KEY,
  company_id uuid NOT NULL REFERENCES companies (id),
  slug text NOT NULL,
  current_version integer NOT NULL,
  audience jsonb NOT NULL,
  is_policy boolean NOT NULL,
  status text NOT NULL CHECK (status IN ('draft', 'published',
    'withdrawn')),
  UNIQUE (company_id, slug),
  UNIQUE (company_id, id)
);

CREATE TABLE intranet_page_versions (
  company_id uuid NOT NULL REFERENCES companies (id),
  page_id uuid NOT NULL,
  version integer NOT NULL,
  title text NOT NULL,
  title_ar text,
  body text NOT NULL,
  body_ar text,
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (page_id, version),
  FOREIGN KEY (company_id, page_id) REFERENCES intranet_pages (company_id, id)
);

CREATE TABLE directory_prefs (
  company_id uuid NOT NULL REFERENCES companies (id),
  employee_id uuid NOT NULL,
  body jsonb NOT NULL,
  PRIMARY KEY (company_id, employee_id),
  FOREIGN KEY (company_id, employee_id) REFERENCES employees (company_id, id)
);

CREATE TABLE intranet_settings (
  company_id uuid PRIMARY KEY REFERENCES companies (id),
  version integer NOT NULL,
  body jsonb NOT NULL
);

ALTER TABLE intranet_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE intranet_posts FORCE ROW LEVEL SECURITY;
ALTER TABLE intranet_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE intranet_pages FORCE ROW LEVEL SECURITY;
ALTER TABLE intranet_page_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE intranet_page_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE directory_prefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE directory_prefs FORCE ROW LEVEL SECURITY;
ALTER TABLE intranet_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE intranet_settings FORCE ROW LEVEL SECURITY;

CREATE POLICY intranet_posts_tenant ON intranet_posts
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY intranet_pages_tenant ON intranet_pages
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY intranet_page_versions_tenant ON intranet_page_versions
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY directory_prefs_tenant ON directory_prefs
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());
CREATE POLICY intranet_settings_tenant ON intranet_settings
  USING (company_id = app_company_id())
  WITH CHECK (company_id = app_company_id());

GRANT SELECT, INSERT, UPDATE ON intranet_posts, intranet_pages,
  intranet_page_versions, directory_prefs, intranet_settings
  TO payroll_app;
