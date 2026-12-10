# Cloudflare D1 (SQLite) setup

The site uses one Cloudflare D1 database (SQLite) for editable site content, event availability, registrations, and eSewa payment records. Payment screenshots are stored as private database BLOBs and are only returned to authenticated admins. Supabase is used only for organizer sign-in and admin-role checks; no Lovable schema changes are required.

1. Create a D1 database named `it-jatraa-content` in the Cloudflare dashboard.
2. Replace the placeholder `database_id` in the root `wrangler.jsonc` with the database ID from Cloudflare.
3. Apply migrations `0001_site_content.sql`, `0002_registrations_and_payments.sql`, `0003_case_insensitive_payment_reference.sql`, `0004_organizers_and_dual_esewa_qrs.sql`, `0005_president_photo.sql`, `0006_vice_president_photo.sql`, `0007_sujit_kunwar_event_coordinator.sql`, `0008_organizer_profile_photos.sql`, and `0009_remove_sudip_kunwar_from_roster.sql` with `npm run db:migrate:remote`.
4. Deploy the site using the existing Cloudflare deployment process.

For local development, `npm run dev` applies the schema to Wrangler's local D1 database, builds the Worker, and runs it with Wrangler at `http://localhost:8787`. Local data is stored under `.wrangler/state/`.

The first successful site-content request inserts the current site defaults, including the organizer roster, organizer photos, and both public eSewa QR images under `public/`. Event registrations are saved in SQLite with a single fee per team/entry (never multiplied by the number of players), an eSewa transaction reference, and a JPEG/PNG/WebP screenshot up to 1 MB. After signing in as an admin at `/auth`, open `/admin` to edit the organizer roster, organizer photos, and payment details, review private payment screenshots, and mark payments verified or rejected.

Existing registrations previously stored in Supabase are not automatically copied into D1. The new admin dashboard reads registration data from D1.

The local Worker preview uses the same D1 binding as the local migration command. Re-run `npm run dev` after code changes to rebuild the Worker.
