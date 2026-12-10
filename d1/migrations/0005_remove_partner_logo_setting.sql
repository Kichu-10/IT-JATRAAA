UPDATE site_content
SET
  content_json = json_remove(content_json, '$.brand.partnerLogoUrl'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'site';
