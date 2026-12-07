ALTER TABLE inventory_items
  ADD COLUMN IF NOT EXISTS stock_quantity integer;

CREATE TABLE IF NOT EXISTS product_reviews (
  id serial PRIMARY KEY,
  item_id integer NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  customer_name text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz
);

CREATE INDEX IF NOT EXISTS product_reviews_item_status_created_idx
  ON product_reviews (item_id, status, created_at DESC);
