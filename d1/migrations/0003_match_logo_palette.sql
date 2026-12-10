UPDATE site_content
SET
  content_json = json_set(
    content_json,
    '$.theme.primary', '#F86800',
    '$.theme.primaryForeground', '#003070',
    '$.theme.background', '#F5F5F5',
    '$.theme.foreground', '#003070',
    '$.theme.paper', '#FFFFFF',
    '$.theme.paperForeground', '#003070',
    '$.theme.navyDeep', '#003070',
    '$.theme.secondary', '#003070',
    '$.theme.secondaryForeground', '#FFFFFF'
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'site';
