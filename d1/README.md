# Database setup

The app stores editable site content, event availability, registrations, and eSewa payment records in SQLite. Payment screenshots are saved as private database BLOBs and are only returned to authenticated admins. Supabase is used for organizer sign-in and admin-role checks.

## Local development

Local development continues to use Cloudflare D1 through Wrangler:

1. `npm run dev` applies the D1 migrations locally, builds the Worker, and starts Wrangler at `http://localhost:8787`.
2. Local D1 data is stored under `.wrangler/state/`.

The first successful site-content request inserts the current site defaults, including organizer details, photos, event rules, and eSewa QR URLs. Registration fees apply once per registered team or individual entry as specified for each event; E-Football is individual-only and its fee is per participant. Registrations store the submitted payment reference and screenshot.

Combo package settings and registrations are stored separately from individual event registrations. The three packages are fixed in the application; organizers can enable or disable each package and choose NPR 3,500 or NPR 3,750 for Tech Combo in the admin dashboard. Combo prices, savings, included competitions, and payment proof are saved with each package registration. Event and payment-reference claims prevent duplicate charges across combo and individual registrations.

## Cloudflare deployment

To keep using D1 in production:

1. Create a D1 database named `it-jatraa-content` in Cloudflare.
2. Replace the placeholder `database_id` in the root `wrangler.jsonc` with the real database ID.
3. Apply the migrations in `d1/migrations/` with `npm run db:migrate:remote`.
4. Deploy the site to Cloudflare Workers using the existing Wrangler deployment process.

## Vercel deployment with Turso

Vercel does not provide Cloudflare D1 bindings. For Vercel, configure a Turso/libSQL database instead:

1. Create a Turso database and obtain its database URL and an auth token.
2. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the Vercel project's Environment Variables for Production (and Preview if needed). Keep the token server-only; do not prefix it with `VITE_` or commit it.
3. Apply the schema once by setting those same variables locally and running `npm.cmd run db:migrate:turso`.
4. In Vercel, use the repository directory containing `package.json` as the Root Directory, `npm run build` as the Build Command, and leave Output Directory unset. Nitro writes the Vercel Build Output API files to `.vercel/output`.
5. Redeploy after saving the environment variables and project settings.

The Vercel build selects Nitro's `vercel` preset automatically. `db:migrate:turso` creates the tables and indexes; it does not copy existing rows from a D1 database. If you have existing D1 registrations or admin-edited content to preserve, export and import that data before switching the production site to Turso.

After signing in as an admin at `/auth`, use `/admin` to edit the organizer roster and payment details, review private payment screenshots, and mark payments verified or rejected.
