# ✨ Glow — Skincare Tracker

A production-ready PWA for tracking your personal skincare routine, optimised for iPhone.

**[Live App →](https://YOUR_USERNAME.github.io/skincare-tracker/)**

---

## Features

- **Today Tab** — Morning/evening checklist with progress bar, streak tracking, and auto phase detection
- **Routine Tab** — Manage your steps with edit/delete, frequency scheduling, and rosacea avoid list
- **Check-In Tab** — Daily skin metrics with sliders, notes, photo upload, and trend charts
- **Fully Offline** — Works with no internet connection via Service Worker
- **IndexedDB Storage** — No data loss: all data persisted in IndexedDB (not localStorage)
- **Data Export** — Download a JSON backup anytime

## iPhone Home Screen Installation

For the best full-screen experience:

1. Open the app in **Safari** on your iPhone
2. Tap the **Share** button (the square with an arrow pointing up)
3. Scroll down and tap **"Add to Home Screen"**
4. Tap **Add** in the top-right
5. Launch from your home screen — it opens full-screen with no browser UI

> The app icon will appear as a teal sparkle on your home screen.

---

## Deploy to GitHub Pages

### One-time setup

1. Fork or clone this repository
2. Go to **Settings → Pages** in your GitHub repo
3. Set **Source** to **GitHub Actions**
4. Push to `main` — the workflow auto-deploys

### Custom domain (optional)

Add a `CNAME` file to the `public/` directory with your domain.

---

## Local Development

```bash
npm install
npm run dev
# Open http://localhost:3000
```

## Build & Export

```bash
# Standard build (for GitHub Pages with repo name in URL)
REPO_NAME=skincare-tracker npm run build

# Build for root domain (username.github.io)
npm run build
```

---

## Tech Stack

- **Next.js 14** (static export)
- **React 18** + TypeScript
- **Tailwind CSS v3**
- **IndexedDB** via [idb](https://github.com/jakearchibald/idb)
- **Recharts** for skin trend chart
- **Lucide React** icons
- **Service Worker** for offline support

## Data & Privacy

All data is stored locally on your device using IndexedDB. Nothing is ever sent to a server. Use the **Export** function to back up your data as JSON.

---

*Built with love for healthy skin 🌿*
