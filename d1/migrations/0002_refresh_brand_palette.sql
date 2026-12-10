UPDATE site_content
SET
  content_json = json_set(
    content_json,
    '$.theme.primary', '#FF7A18',
    '$.theme.background', '#06182C',
    '$.theme.foreground', '#F2F6FC',
    '$.theme.paper', '#F4F7FA',
    '$.theme.paperForeground', '#09182B',
    '$.theme.navyDeep', '#020A14',
    '$.theme.secondary', '#4DD8F2',
    '$.theme.secondaryForeground', '#06182C'
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'site';
