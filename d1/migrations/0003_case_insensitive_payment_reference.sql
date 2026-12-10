DROP INDEX IF EXISTS registrations_unique_payment_reference;
CREATE UNIQUE INDEX registrations_unique_payment_reference
  ON registrations (lower(payment_reference));
