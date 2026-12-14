UPDATE site_content
SET content_json = json_set(
  json_remove(content_json, '$.schedule[3]', '$.schedule[2]'),
  '$.brand.tagline', '5 arenas. 2 days. 1 epic showdown.',
  '$.brand.dateEnglish', 'Poush 09–10',
  '$.brand.dateNepali', 'पौष ०९–१०',
  '$.events[1].fee', 800,
  '$.events[2].fee', 800
)
WHERE id = 'site';
