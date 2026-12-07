CREATE TABLE IF NOT EXISTS store_social_posts (
  id            serial PRIMARY KEY,
  platform      text NOT NULL CHECK (platform IN ('YOUTUBE', 'INSTAGRAM')),
  url           text NOT NULL UNIQUE,
  title         text,
  active        boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS store_social_posts_active_order_idx
  ON store_social_posts (active, display_order, created_at DESC);
