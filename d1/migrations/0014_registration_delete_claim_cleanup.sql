CREATE TRIGGER IF NOT EXISTS registrations_cleanup_claims_after_delete
AFTER DELETE ON registrations
BEGIN
  DELETE FROM registration_event_claims WHERE registration_code = OLD.registration_code;
  DELETE FROM registration_payment_reference_claims WHERE registration_code = OLD.registration_code;
END;

CREATE TRIGGER IF NOT EXISTS combo_registrations_cleanup_claims_after_delete
AFTER DELETE ON combo_registrations
BEGIN
  DELETE FROM registration_event_claims WHERE registration_code = OLD.registration_code;
  DELETE FROM registration_payment_reference_claims WHERE registration_code = OLD.registration_code;
END;
