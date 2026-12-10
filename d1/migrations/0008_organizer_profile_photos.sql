UPDATE site_content
SET content_json = json_remove(
  json_set(
    content_json,
    '$.organizers.eventCoordinators',
    json(
      (
        SELECT json_group_array(
          json_object(
            'name', coordinator.name,
            'photoUrl',
            CASE
              WHEN coordinator.name = COALESCE(
                NULLIF(json_extract(content_json, '$.organizers.eventCoordinatorPhotoName'), ''),
                'Sujit Kunwar'
              )
              THEN COALESCE(
                NULLIF(coordinator.photo_url, ''),
                NULLIF(json_extract(content_json, '$.organizers.eventCoordinatorPhotoUrl'), ''),
                CASE
                  WHEN coordinator.name = 'Sujit Kunwar'
                  THEN '/organizers/event-coordinator-sujit-kunwar.jpg'
                  ELSE ''
                END
              )
              WHEN coordinator.name = 'Aaryan Gautam'
              THEN COALESCE(
                NULLIF(coordinator.photo_url, ''),
                '/organizers/event-coordinator-aaryan-gautam.jpg'
              )
              WHEN coordinator.name = 'Samir Sapkota'
              THEN COALESCE(
                NULLIF(coordinator.photo_url, ''),
                '/organizers/event-coordinator-samir-sapkota.jpg'
              )
              WHEN coordinator.name = 'Sujit Kunwar'
              THEN COALESCE(
                NULLIF(coordinator.photo_url, ''),
                '/organizers/event-coordinator-sujit-kunwar.jpg'
              )
              ELSE COALESCE(coordinator.photo_url, '')
            END
          )
        )
        FROM (
          SELECT ec.value AS name, '' AS photo_url
          FROM json_each(content_json, '$.organizers.eventCoordinators') AS ec
          WHERE ec.type = 'text'

          UNION ALL

          SELECT
            json_extract(ec.value, '$.name') AS name,
            COALESCE(json_extract(ec.value, '$.photoUrl'), '') AS photo_url
          FROM json_each(content_json, '$.organizers.eventCoordinators') AS ec
          WHERE ec.type = 'object'

          UNION ALL

          SELECT 'Aaryan Gautam', ''
          WHERE NOT EXISTS (
            SELECT 1
            FROM json_each(content_json, '$.organizers.eventCoordinators') AS ec
            WHERE CASE
              WHEN ec.type = 'object' THEN json_extract(ec.value, '$.name')
              ELSE ec.value
            END = 'Aaryan Gautam'
          )

          UNION ALL

          SELECT 'Samir Sapkota', ''
          WHERE NOT EXISTS (
            SELECT 1
            FROM json_each(content_json, '$.organizers.eventCoordinators') AS ec
            WHERE CASE
              WHEN ec.type = 'object' THEN json_extract(ec.value, '$.name')
              ELSE ec.value
            END = 'Samir Sapkota'
          )

          UNION ALL

          SELECT 'Sujit Kunwar', ''
          WHERE NOT EXISTS (
            SELECT 1
            FROM json_each(content_json, '$.organizers.eventCoordinators') AS ec
            WHERE CASE
              WHEN ec.type = 'object' THEN json_extract(ec.value, '$.name')
              ELSE ec.value
            END = 'Sujit Kunwar'
          )
        ) AS coordinator
      )
    ),
    '$.organizers.treasurerPhotoUrl',
    COALESCE(
      NULLIF(json_extract(content_json, '$.organizers.treasurerPhotoUrl'), ''),
      '/organizers/treasurer-royam-nagila.jpg'
    ),
    '$.organizers.volunteerHeadPhotoUrl',
    COALESCE(
      NULLIF(json_extract(content_json, '$.organizers.volunteerHeadPhotoUrl'), ''),
      '/organizers/volunteer-head-rohit-thapa.jpg'
    )
  ),
  '$.organizers.eventCoordinatorPhotoName',
  '$.organizers.eventCoordinatorPhotoUrl'
)
WHERE id = 'site';
