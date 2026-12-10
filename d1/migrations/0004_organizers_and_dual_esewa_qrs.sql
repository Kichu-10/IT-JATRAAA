UPDATE site_content
SET content_json = json_set(
  content_json,
  '$.organizers',
  json_object(
    'president', COALESCE(NULLIF(json_extract(content_json, '$.organizers.president'), ''), 'Krichan Adhikari'),
    'vicePresident', COALESCE(NULLIF(json_extract(content_json, '$.organizers.vicePresident'), ''), 'Sameer Chettri'),
    'eventCoordinators', json(COALESCE(json_extract(content_json, '$.organizers.eventCoordinators'), '["Aaryan Gautam","Sudip Kunwar","Samir Sapkota"]')),
    'treasurer', COALESCE(NULLIF(json_extract(content_json, '$.organizers.treasurer'), ''), 'Royam Nagila'),
    'volunteerHead', COALESCE(NULLIF(json_extract(content_json, '$.organizers.volunteerHead'), ''), 'Rohit Thapa')
  ),
  '$.payment',
  json_object(
    'qrImageUrl', COALESCE(json_extract(content_json, '$.payment.qrImageUrl'), ''),
    'recipientOneQrUrl', COALESCE(NULLIF(json_extract(content_json, '$.payment.recipientOneQrUrl'), ''), '/payments/esewa-rameshwor-nagila.jpg'),
    'recipientOneName', COALESCE(NULLIF(json_extract(content_json, '$.payment.recipientOneName'), ''), 'Rameshwor Nagila'),
    'recipientOnePhone', COALESCE(NULLIF(json_extract(content_json, '$.payment.recipientOnePhone'), ''), '9703907559'),
    'recipientTwoQrUrl', COALESCE(NULLIF(json_extract(content_json, '$.payment.recipientTwoQrUrl'), ''), '/payments/esewa-krichan-adhikari.jpg'),
    'recipientTwoName', COALESCE(NULLIF(json_extract(content_json, '$.payment.recipientTwoName'), ''), 'Krichan Adhikari'),
    'recipientTwoPhone', COALESCE(NULLIF(json_extract(content_json, '$.payment.recipientTwoPhone'), ''), '9744258153'),
    'instructions', COALESCE(json_extract(content_json, '$.payment.instructions'), 'Scan either eSewa QR or pay to the matching number, then enter your transaction reference and upload the payment screenshot.')
  )
)
WHERE id = 'site';
