ALTER TABLE cms_articles ADD COLUMN author_credentials TEXT NOT NULL DEFAULT '';
ALTER TABLE cms_articles ADD COLUMN reviewer TEXT NOT NULL DEFAULT '';
ALTER TABLE cms_articles ADD COLUMN reviewer_credentials TEXT NOT NULL DEFAULT '';
ALTER TABLE cms_articles ADD COLUMN last_updated_date TEXT;
ALTER TABLE cms_articles ADD COLUMN sources_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE cms_articles ADD COLUMN affiliate_disclosure INTEGER NOT NULL DEFAULT 0;
ALTER TABLE cms_articles ADD COLUMN faqs_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE cms_articles ADD COLUMN canonical_url TEXT;
ALTER TABLE cms_articles ADD COLUMN noindex INTEGER NOT NULL DEFAULT 0;
ALTER TABLE cms_articles ADD COLUMN thumbnail_width INTEGER;
ALTER TABLE cms_articles ADD COLUMN thumbnail_height INTEGER;

CREATE TABLE cms_article_revisions (
  id TEXT PRIMARY KEY NOT NULL,
  article_id TEXT NOT NULL,
  snapshot_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX cms_article_revisions_article_created
  ON cms_article_revisions (article_id, created_at DESC);
