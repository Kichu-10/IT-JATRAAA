UPDATE site_content
SET content_json = json_set(
  content_json,
  '$.organizers.vicePresidentPhotoUrl',
  COALESCE(
    NULLIF(json_extract(content_json, '$.organizers.vicePresidentPhotoUrl'), ''),
    '/organizers/vice-president-sameer-chettri.jpg'
  )
)
WHERE id = 'site';
