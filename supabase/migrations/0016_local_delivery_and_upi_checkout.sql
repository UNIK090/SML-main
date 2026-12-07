ALTER TABLE shop_profile
  ADD COLUMN IF NOT EXISTS upi_vpa text,
  ADD COLUMN IF NOT EXISTS payment_qr_data text,
  ADD COLUMN IF NOT EXISTS payment_qr_mime_type text,
  ADD COLUMN IF NOT EXISTS payment_qr_byte_size integer;

ALTER TABLE store_orders
  ADD COLUMN IF NOT EXISTS delivery_provider text,
  ADD COLUMN IF NOT EXISTS delivery_tracking_url text,
  ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'ON_CONFIRMATION';
