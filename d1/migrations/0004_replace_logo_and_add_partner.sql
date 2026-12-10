UPDATE site_content
SET
  content_json = json_set(
    content_json,
    '$.brand.logoUrl', '/it-jatraa-logo-clean.png',
    '$.brand.partnerLogoUrl', '/it-club-orbit-mark.svg'
  ),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'site';
