ALTER TABLE registrations ADD COLUMN team_logo BLOB;
ALTER TABLE registrations ADD COLUMN team_logo_mime TEXT;

ALTER TABLE combo_registrations ADD COLUMN team_logo BLOB;
ALTER TABLE combo_registrations ADD COLUMN team_logo_mime TEXT;
