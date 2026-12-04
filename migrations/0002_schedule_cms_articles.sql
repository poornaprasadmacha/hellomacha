ALTER TABLE cms_articles ADD COLUMN scheduled_at TEXT;
ALTER TABLE cms_articles ADD COLUMN rebuild_pending INTEGER NOT NULL DEFAULT 0
  CHECK (rebuild_pending IN (0, 1));

CREATE INDEX cms_articles_scheduled_at
  ON cms_articles (status, scheduled_at);
