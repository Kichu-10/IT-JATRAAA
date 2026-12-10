UPDATE site_content
SET content_json = json_set(
  content_json,
  '$.organizers.presidentPhotoUrl',
  COALESCE(
    NULLIF(json_extract(content_json, '$.organizers.presidentPhotoUrl'), ''),
    '/organizers/president-krichan-adhikari.jpg'
  )
)
WHERE id = 'site';
