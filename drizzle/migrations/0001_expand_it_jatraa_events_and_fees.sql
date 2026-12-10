ALTER TABLE public.event_settings DROP CONSTRAINT event_settings_event_check;
ALTER TABLE public.event_settings ADD CONSTRAINT event_settings_event_check CHECK (event IN ('hackathon', 'esports', 'robo_battle', 'freefire', 'pubg', 'efootball', 'robotics'));

INSERT INTO public.event_settings (event) VALUES
  ('freefire'), ('pubg'), ('efootball'), ('robotics')
ON CONFLICT (event) DO NOTHING;

ALTER TABLE public.registrations ADD COLUMN event_option text;
ALTER TABLE public.registrations ADD COLUMN registration_fee integer NOT NULL DEFAULT 0 CHECK (registration_fee >= 0);
ALTER TABLE public.registrations ADD CONSTRAINT registrations_event_option_check CHECK (event_option IS NULL OR event_option IN ('battle_royale', 'robo_battle', 'robo_race'));

ALTER TABLE public.registrations ALTER COLUMN registration_code SET DEFAULT ('ITJ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)));