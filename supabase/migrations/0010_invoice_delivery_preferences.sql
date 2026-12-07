ALTER TABLE shop_profile
  ADD COLUMN IF NOT EXISTS auto_whatsapp_invoices boolean,
  ADD COLUMN IF NOT EXISTS auto_sms_invoices boolean;
