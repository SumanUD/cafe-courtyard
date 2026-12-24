CREATE TABLE IF NOT EXISTS articles (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL,
  excerpt text NOT NULL,
  content text NOT NULL,
  image text NOT NULL,
  author text NOT NULL,
  author_image text NOT NULL DEFAULT '',
  reading_time text NOT NULL DEFAULT '',
  featured boolean NOT NULL DEFAULT false,
  created_at date NOT NULL DEFAULT CURRENT_DATE,
  is_published boolean NOT NULL DEFAULT false,
  seo_title text NOT NULL DEFAULT '',
  seo_description text NOT NULL DEFAULT '',
  canonical_url text NOT NULL DEFAULT '',
  social_image text NOT NULL DEFAULT '',
  no_index boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS page_seo (
  path text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  canonical_url text NOT NULL DEFAULT '',
  social_image text NOT NULL DEFAULT '',
  no_index boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS contact_submissions (
  id bigserial PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS articles_published_created_idx
  ON articles (is_published, created_at DESC);

CREATE INDEX IF NOT EXISTS contact_submissions_created_idx
  ON contact_submissions (created_at DESC);

CREATE TABLE IF NOT EXISTS seed_markers (
  key text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dishes (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL,
  tagline text NOT NULL DEFAULT '',
  image text NOT NULL,
  gallery jsonb NOT NULL DEFAULT '[]',
  story text NOT NULL DEFAULT '',
  origin text NOT NULL DEFAULT '',
  ingredients jsonb NOT NULL DEFAULT '[]',
  method jsonb NOT NULL DEFAULT '[]',
  chef_notes text NOT NULL DEFAULT '',
  chef_name text NOT NULL DEFAULT '',
  pairings jsonb NOT NULL DEFAULT '[]',
  dietary jsonb NOT NULL DEFAULT '[]',
  prep_time text NOT NULL DEFAULT '',
  cook_time text NOT NULL DEFAULT '',
  serves text NOT NULL DEFAULT '',
  difficulty text NOT NULL DEFAULT '',
  spice_level smallint NOT NULL DEFAULT 0,
  price text NOT NULL DEFAULT '',
  related_story_slug text NOT NULL DEFAULT '',
  featured boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  seo_title text NOT NULL DEFAULT '',
  seo_description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS dishes_published_sort_idx
  ON dishes (is_published, sort_order, created_at DESC);

CREATE TABLE IF NOT EXISTS gallery_categories (
  id bigserial PRIMARY KEY,
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS gallery_items (
  id bigserial PRIMARY KEY,
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  image text NOT NULL,
  category_id bigint REFERENCES gallery_categories (id) ON DELETE SET NULL,
  featured boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gallery_items_published_sort_idx
  ON gallery_items (is_published, sort_order, created_at DESC);

CREATE TABLE IF NOT EXISTS discussions (
  id bigserial PRIMARY KEY,
  title text NOT NULL,
  prompt text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  author text NOT NULL DEFAULT '',
  is_featured boolean NOT NULL DEFAULT false,
  is_open boolean NOT NULL DEFAULT true,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS discussion_comments (
  id bigserial PRIMARY KEY,
  discussion_id bigint NOT NULL REFERENCES discussions (id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL,
  comment text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS discussion_comments_discussion_status_idx
  ON discussion_comments (discussion_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS polls (
  id bigserial PRIMARY KEY,
  question text NOT NULL,
  description text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT false,
  ends_at date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS polls_single_active_idx
  ON polls (is_active) WHERE is_active;

CREATE TABLE IF NOT EXISTS poll_options (
  id bigserial PRIMARY KEY,
  poll_id bigint NOT NULL REFERENCES polls (id) ON DELETE CASCADE,
  label text NOT NULL,
  description text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS poll_votes (
  id bigserial PRIMARY KEY,
  poll_id bigint NOT NULL REFERENCES polls (id) ON DELETE CASCADE,
  option_id bigint NOT NULL REFERENCES poll_options (id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (poll_id, email)
);
