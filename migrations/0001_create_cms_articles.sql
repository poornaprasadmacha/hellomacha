CREATE TABLE cms_articles (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  seo_title TEXT NOT NULL,
  seo_description TEXT NOT NULL,
  focus_keyword TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  body_json TEXT NOT NULL,
  category TEXT NOT NULL,
  tags_json TEXT NOT NULL DEFAULT '[]',
  thumbnail_url TEXT,
  thumbnail_alt TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
  word_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT
);

CREATE INDEX cms_articles_status_published_at
  ON cms_articles (status, published_at DESC);

CREATE INDEX cms_articles_updated_at
  ON cms_articles (updated_at DESC);
