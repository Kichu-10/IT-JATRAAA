UPDATE site_content
SET
  content_json = json_set(
    content_json,
    '$.theme.primary', '#FF6B00',
    '$.theme.primaryForeground', '#071A30',
    '$.theme.background', '#F6F8FC',
    '$.theme.foreground', '#10233D',
    '$.theme.paper', '#FFFFFF',
    '$.theme.paperForeground', '#10233D',
    '$.theme.navyDeep', '#07172E',
    '$.theme.secondary', '#15B8C4',
    '$.theme.secondaryForeground', '#06263B'
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'site';
