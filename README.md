# Morning Ice Picks

Mobile-first PWA: daily NHL-first parlay picks, published at 7:30 AM local time. Informational only; no wagering in the app.

## Run
    npm install
    cp .env.example .env.local   # optional: runs on mock data with no keys
    npm run dev                  # http://localhost:3000

## How the 7:30 AM pipeline works (`vercel.json`, `/api/cron/[job]`)
- `prepare` (5:30 AM CT): fetch slate, odds, injuries, goalies; build a draft slate.
- `publish` (7:30 AM): publish the draft and send the Web Push. Two UTC cron entries cover CST/CDT; the route only acts inside the local 7:30 window (`?force=1` overrides when authorized).
- `goalies` (every 30 min, afternoon): flips "Projected" to "Confirmed" and flags changes.
- `grade` (4 AM CT): grades yesterday's parlays Won/Lost/Push.
All cron calls require `Authorization: Bearer $CRON_SECRET`.

## Going live
1. Supabase: run `supabase/schema.sql`, set `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`.
2. Odds: set `ODDS_API_KEY` (provider in `src/lib/providers/odds-api.ts`; mock in `mock.ts`).
3. Push: `npm run vapid`, set the three VAPID vars.
4. Set `APP_TIMEZONE` (default America/Chicago) and deploy (Vercel cron reads `vercel.json`).
5. Regenerate icons with `npm run icons`.
