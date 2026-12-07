ALTER TABLE store_orders
  ADD COLUMN IF NOT EXISTS email_updates boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS email_updates_at timestamptz;
