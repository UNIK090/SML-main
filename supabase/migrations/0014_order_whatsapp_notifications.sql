ALTER TABLE store_orders
  ADD COLUMN IF NOT EXISTS whatsapp_updates boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS whatsapp_updates_at timestamptz;
