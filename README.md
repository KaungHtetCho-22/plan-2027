# Plan 2027

A resolution plan, calendar and private journal. It is a static page on GitHub Pages; saved data lives in Supabase (Postgres).

| Path | What it is |
|---|---|
| `site/index.html` | The page |
| `site/cloud.js` | Sign-in, sync and the offline copy |
| `site/papers.js`, `site/papers.css` | Paper boards: notes, drawing, arrows and images |
| `site/config.js` | Supabase project URL and publishable key |
| `supabase/migrations/` | Database table and access rules |
| `supabase/functions/day-ai/` | AI server function: sorts a day into entries and writes the weekly letter |
| `.github/workflows/pages.yml` | Deploys `site/` on every push to `main` |

## Set up

1. **Supabase:** create a project, open the SQL Editor and run the files in `supabase/migrations/` in order.
2. **Your account:** in Authentication, add a user with your email and a strong password, marked as confirmed. Then turn off new sign-ups.
3. **Config:** copy the project URL and the *publishable* (or `anon`) key into `site/config.js`. Never use the `secret` or `service_role` key.
4. **GitHub:** push to `main`, then in Settings, Pages, set the source to **GitHub Actions**.

With `config.js` empty, the page still works and saves in the browser only.

## AI (optional)

1. Run the `ai_usage` migration and deploy the `day-ai` function, with JWT checking on.
2. Add your Claude API key as the function secret `ANTHROPIC_API_KEY`. It never belongs in this repository.
3. The cap is 40 requests a day per person. Change `cap` in `ai_take()` to adjust it.

Nothing is sent until you turn AI on in the page, and nothing it suggests is saved until you approve it.

## Good to know

- Each person can read and change only their own rows. The rules are in the migration.
- No personal entries belong in this repository. They stay in the database.
- Offline changes wait on the device and sync later. If two devices edit the same page of the journal, the last one to sync wins.
- The journal's **All** page has a button that copies everything as text, for backups.
