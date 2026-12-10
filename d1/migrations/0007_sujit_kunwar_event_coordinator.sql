UPDATE site_content
SET content_json = json_set(
  content_json,
  '$.organizers.eventCoordinators',
  json(
    CASE
      WHEN EXISTS (
        SELECT 1
        FROM json_each(
          COALESCE(json_extract(content_json, '$.organizers.eventCoordinators'), '[]')
        )
        WHERE value = 'Sujit Kunwar'
      )
      THEN COALESCE(json_extract(content_json, '$.organizers.eventCoordinators'), '[]')
      ELSE json_insert(
        COALESCE(json_extract(content_json, '$.organizers.eventCoordinators'), '[]'),
        '$[#]',
        'Sujit Kunwar'
      )
    END
  ),
  '$.organizers.eventCoordinatorPhotoName',
  COALESCE(
    NULLIF(json_extract(content_json, '$.organizers.eventCoordinatorPhotoName'), ''),
    'Sujit Kunwar'
  ),
  '$.organizers.eventCoordinatorPhotoUrl',
  COALESCE(
    NULLIF(json_extract(content_json, '$.organizers.eventCoordinatorPhotoUrl'), ''),
    '/organizers/event-coordinator-sujit-kunwar.jpg'
  )
)
WHERE id = 'site';
