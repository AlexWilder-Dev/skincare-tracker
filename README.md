# Skin — Skincare Tracker

A guided skincare PWA for iPhone. Products unlock on a timeline rather than all at
once, weekly photo check-ins track progress, and push reminders arrive at 08:00 and
20:00 UK time.

Deployed on **Vercel**. Next.js 14 App Router, TypeScript, IndexedDB, custom web push.

---

## Features

| | |
|---|---|
| **Today** | Morning / evening checklist, streak, progress, milestone and check-in banners |
| **Routine** | Edit steps across morning, evening, body and minoxidil sections |
| **Products** | Static library: what each product is, what it treats, how to apply it |
| **Progress** | Streak, weekly and all-time completion, metric trends, photo and milestone timelines |
| **Check-in** | Weekly ratings, notes, and separate face / arms progress photos |

### Guided timeline

Set a routine start date during onboarding (defaults to today, editable in settings).

- **Day 1–14** — core routine: cleanser, niacinamide, azelaic acid, moisturiser, SPF, caffeine eyes
- **Day 15** — Retinol 0.2% unlocks, Tuesdays and Fridays only
- **Day 28** — a one-time, dismissible prompt to ask a GP about Skinoren (prescription azelaic acid 20%)

Locked items render greyed with a padlock and "unlocks in X days". A dismissible
banner announces each unlock.

**Minoxidil has its own independent start date**, set separately in settings. It is
never gated by the skincare timeline.

Edge cases handled:
- **Start date in the past** — everything already passed is unlocked immediately.
- **Start date changed later** — unlocks recalculate. If a milestone becomes locked
  again its "seen" flag is cleared, so the banner reappears when it re-unlocks.
- **Opened after a long gap** — several milestones can be crossed at once; the most
  recent unseen one is shown rather than a stack of banners. The weekly check-in
  prompt produces one prompt, not a backlog.

### Absorption timers

An optional tap-to-start 60-second countdown appears after azelaic acid in both
routines. It tracks an absolute end time, so backgrounding the app does not slow it
down. The minoxidil card shows a **static** notice to let it dry fully before applying
anything else — deliberately not a countdown.

---

## Data and storage

Everything is in **IndexedDB**. There is no `localStorage` anywhere.

**Schema (`skin-routine-v3`)**

| Version | Contents |
|---|---|
| v1 | `steps`, `completions`, `checkins`, `appState`. Photos were base64 data URLs on the check-in. |
| v2 | Adds `photos` (real `Blob`s), moves check-in photos to `photoIds`, extends `appState` with timeline fields. |

The v1 → v2 migration is non-destructive and verified:

- Completions and check-in ratings/notes are preserved.
- Legacy base64 photos are decoded to `Blob`s and moved into the `photos` store.
  (Decoding is synchronous — awaiting a `fetch` or `FileReader` inside a
  `versionchange` transaction would let it auto-close before the writes land.)
- Shipped steps are updated to the current definition; **user-created steps are left
  untouched**.
- The routine start date is **inferred from the earliest existing completion**, so an
  existing user is not reset to day 1 and does not lose retinol they had already
  unlocked.

**Photos** are resized to a max 800px long edge and re-encoded as JPEG at quality 0.7
before storage, as `Blob`s rather than base64 (base64 is ~33% larger than the bytes it
encodes). A 2400×1600 / 4.2 MB source lands at 800×533 / 4.6 KB.

**Export** — settings offers JSON export (routine, completions, check-ins; photos
excluded so the file stays small) and a separate **Export photos** action producing a
zip foldered by `face/` and `arms/` with a manifest.

---

## Push notifications

Custom implementation — no OneSignal or other third-party push service.

- **VAPID keypair** generated with `web-push`. The private key lives only in Vercel
  environment variables and is never committed.
- **Subscriptions** are persisted server-side in **Vercel Blob** (`skincare-push-private`),
  written with `access: 'private'` — a `PushSubscription`'s endpoint and keys are
  effectively a capability, so they must not sit behind a public URL.
- `POST /api/subscribe` stores a subscription (deduplicated by endpoint).
  `DELETE /api/subscribe` removes one. `GET` returns a count only, never the keys.
- `GET /api/push` is the cron target and sends via the `web-push` library. Endpoints
  returning 404/410 are pruned automatically.

### Scheduling: how BST is handled without hardcoding UTC

Crons run in UTC; the app is used in the UK, which shifts between GMT and BST.

**This account is on Vercel's Hobby plan, where the minimum cron interval is once per
day and timing is only accurate to the hour (±59 min).** An hourly `0 * * * *`
expression fails at deploy time. So the intended "run hourly, check the London clock"
approach is not available.

Rather than fall back to local notifications alone, `vercel.json` schedules **four
daily crons** — each legal on Hobby, since each fires once per day:

```
0 7  * * *   0 8  * * *   0 19 * * *   0 20 * * *
```

The handler does **not** trust those hours. It asks what `Europe/London` reads right
now and only sends when that is 08:00 or 20:00. Exactly one cron of each pair lands in
the correct London hour:

| | 07:00 UTC | 08:00 UTC | 19:00 UTC | 20:00 UTC |
|---|---|---|---|---|
| **GMT** (winter) | — | **morning** | — | **evening** |
| **BST** (summer) | **morning** | — | **evening** | — |

Both edges of the ±59 min window resolve to the same slot, so imprecise firing is
safe, and the twice-yearly clock change needs no redeploy. A send-state marker in Blob
keeps it to one notification per slot per London day even if a cron retries.

**Local notification fallback** is also active as a backup: on each launch the app
hands the service worker the next 7 days of reminder times. Its limits are real — a
service worker is terminated within seconds of going idle and iOS does not keep
background timers alive — so it covers reminders falling due while the app is in use
and not much beyond. Cron push is the path that works with the phone in a pocket.

### iOS specifics

- iOS only delivers web push to a PWA **installed to the home screen**. The app detects
  standalone mode (`navigator.standalone` and the `display-mode` media query).
- If not installed, permission is **never requested** — install instructions are shown
  instead. Asking from a Safari tab produces a permission that can never deliver.
- Permission is requested **only from a direct user gesture** (the "Enable reminders"
  button). Requesting on page load fails silently on iOS and burns the prompt.
- "Enable reminders" appears in settings and post-onboarding, only when installed and
  permission is not yet granted.
- Every step degrades gracefully — if permission is denied the app remains fully usable.

Copy: morning **"Morning routine time 🌿"**, evening **"Evening routine time 🌙"**.

### One service worker

`public/sw.js` handles offline caching, `push` and `notificationclick`, plus the local
reminder timers. A second worker for push would evict the caching one, so all three
concerns live in the single file. API routes are explicitly excluded from caching.

---

## Environment variables

Set in Vercel across production, preview and development:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | VAPID public key (client subscribes with it) |
| `VAPID_PRIVATE_KEY` | VAPID private key — server only, never committed |
| `VAPID_SUBJECT` | `mailto:` contact for the push service |
| `CRON_SECRET` | Vercel sends this as `Authorization: Bearer` on cron requests |
| `BLOB_READ_WRITE_TOKEN` | Injected by the connected Vercel Blob store |

Pull them locally with `vercel env pull .env.local`.

---

## Development

```bash
npm install
vercel env pull .env.local
npm run dev
```

Build and check the API routes are reachable:

```bash
npm run build
npm start
curl localhost:3000/api/health
```

Trigger a push by hand (bypasses the time gate):

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://<your-deployment>/api/push?slot=morning"
```

---

## Design

`#0c1614` background, `#3dd9b3` accent, DM Serif Display headings, DM Sans body.
Mobile first, built for a 390px iPhone viewport with safe-area insets respected.
Locked items are muted with a padlock; milestone banners are celebratory but restrained.

---

## Notes

- Migrated from GitHub Pages static export to Vercel. `output: 'export'` is
  incompatible with the API routes push requires, and `trailingSlash` would have
  redirected API POSTs.
- All product library content is static and ships with the app — nothing is fetched at
  runtime, so every card is readable offline.
- This app tracks a personal routine. It is not medical advice; the day-28 prompt exists
  precisely because a GP is the right person to ask about prescription options.
