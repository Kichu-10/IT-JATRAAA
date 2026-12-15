ALTER TABLE combo_package_settings
  ADD COLUMN discount_amount INTEGER NOT NULL DEFAULT 200
  CHECK (discount_amount IN (200, 300, 400, 500, 600, 700));

UPDATE combo_package_settings
SET discount_amount = CASE package_key
  WHEN 'gaming' THEN 200
  WHEN 'tech' THEN 500
  WHEN 'all_in_one' THEN 400
END;
