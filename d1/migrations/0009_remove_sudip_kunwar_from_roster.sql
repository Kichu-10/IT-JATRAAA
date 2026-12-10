UPDATE site_content
SET content_json = json_set(
  content_json,
  '$.organizers.eventCoordinators',
  json(
    (
      SELECT json_group_array(
        json_object(
          'name', json_extract(coordinator.value, '$.name'),
          'photoUrl', COALESCE(json_extract(coordinator.value, '$.photoUrl'), '')
        )
      )
      FROM json_each(content_json, '$.organizers.eventCoordinators') AS coordinator
      WHERE COALESCE(json_extract(coordinator.value, '$.name'), '') <> 'Sudip Kunwar'
    )
  )
)
WHERE id = 'site';
