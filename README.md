# Meridian

A resolution plan, calendar and private journal. It is a static page on GitHub Pages; saved data lives in Supabase (Postgres).

| Path | What it is |
|---|---|
| `site/index.html` | The page |
| `site/brand.js` | The Meridian name and its opening scene |
| `site/cloud.js` | Sign-in, sync and the offline copy |
| `site/papers.js`, `site/papers.css` | Paper boards: notes, drawing, arrows and images |
| `site/reads.js`, `site/reads-data.js`, `site/reads.css` | Meridian's Choice: two papers a week, with summaries |
| `site/news.js`, `site/cards-data.js`, `site/news.css` | News page: tabs, AI headlines, and five flashcards a day |
| `site/meals.js`, `site/meals-data.js`, `site/foods-data.js`, `tools/foods.py` | Meal planner: daily needs, recipes, nutrition values (USDA SR 28) |
| `site/shop.js`, `site/shop.css` | Shopping list: add things by kind, tick them off, buy again |
| `site/fruit.js`, `site/fruit-data.js`, `site/fruit.css` | Fruit guide: daily pick, seasons, what you ate |
| `site/wide.css` | iPad and computer layouts |
| `site/timer.js`, `site/timer.css` | Focus page: Pomodoro timer and history |
| `site/deco.js`, `site/deco.css` | Home pictures for match days, holidays and weekends |
| `site/lfc.js`, `site/lfc.css` | Red theme and match card on days Liverpool play |
| `tools/fresh.py` | Collects new papers and AI headlines, twice a day |
| `site/music.js` | Background music, made live in the browser |
| `site/moments.js`, `site/moments.css` | Moments: a private photo and note album |
| `site/dial.js` | Home: the year as a dial, drawn on a canvas |
| `site/config.js` | Supabase project URL and publishable key |
| `supabase/migrations/` | Database table and access rules |
| `.github/workflows/pages.yml` | Deploys `site/` on every push to `main` |

## Set up

1. **Supabase:** create a project, open the SQL Editor and run the files in `supabase/migrations/` in order.
2. **Your account:** in Authentication, add a user with your email and a strong password, marked as confirmed. 
3. **Config:** copy the project URL and the *publishable* (or `anon`) key into `site/config.js`. Never use the `secret` or `service_role` key.
4. **GitHub:** push to `main`, then in Settings, Pages, set the source to **GitHub Actions**.

With `config.js` empty, the page still works and saves in the browser only.

## Letting others in

- People register with an invite code. Admins make codes from **Invite people** (under **Account** in the menu). Make someone an admin in the SQL Editor: `insert into private.admins (user_id) select id from auth.users where email = '...';` Never commit a code.
- In Authentication, turn **Allow new users to sign up** on. Supabase's built-in email reaches only your own team, so either turn **Confirm email** off or connect your own SMTP server.
- An invite link looks like `.../plan-2027/#join-CODE`.

## Good to know

- Each person can read and change only their own rows. The rules are in the migration.
- No personal entries belong in this repository. They stay in the database.
- Offline changes wait on the device and sync later. If two devices edit the same page of the journal, the last one to sync wins.
- The journal's **All** page has a button that copies everything as text, for backups.
