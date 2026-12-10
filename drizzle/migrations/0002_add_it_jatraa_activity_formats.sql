ALTER TABLE public.registrations DROP CONSTRAINT registrations_event_option_check;
UPDATE public.registrations SET event_option = 'freefire_br' WHERE event_option = 'battle_royale';
ALTER TABLE public.registrations ADD CONSTRAINT registrations_event_option_check CHECK (event_option IS NULL OR event_option IN ('freefire_br', 'freefire_cs', 'pubg', 'efootball', 'robo_battle', 'robo_race'));