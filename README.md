<div align="center">
  <img src="public/img/swarr-logo.svg" alt="Swarr logo" width="72" height="72" />
  <h1>Swarr</h1>
  <p><strong>Play free. listen close.</strong></p>
  <p>
    Official website and live release hub for <strong>Swarr</strong> — a free, open-source, ad-free music player built exclusively for Android phones (Android 8.0+).
  </p>
  <p>
    <a href="https://github.com/prxshxnt-dev/Swarr/releases/latest">
      <img src="https://img.shields.io/github/v/release/prxshxnt-dev/Swarr?label=latest%20release&color=e5483a" alt="Latest release" />
    </a>
    <a href="https://github.com/prxshxnt-dev/Swarr/blob/main/LICENSE">
      <img src="https://img.shields.io/github/license/prxshxnt-dev/Swarr?color=222222" alt="GPL-3.0 license" />
    </a>
    <a href="https://github.com/prxshxnt-dev/Swarr/releases">
      <img src="https://img.shields.io/github/downloads/prxshxnt-dev/Swarr/total?label=downloads&color=222222" alt="GitHub downloads" />
    </a>
    <img src="https://img.shields.io/badge/platform-Android%208.0%2B-3ddc84" alt="Android 8.0+" />
  </p>
  <p>
    <a href="https://github.com/prxshxnt-dev/Swarr">App Repository</a> &middot;
    <a href="https://github.com/prxshxnt-dev/Swarr/releases/latest">Download APK</a> &middot;
    <a href="https://github.com/prxshxnt-dev/Swarr/issues">Report an Issue</a>
  </p>
</div>

---

## Overview

Swarr is built for people who want their music without ads, trackers, or required accounts. This repository powers the Swarr web experience, combining interactive feature previews with real-time GitHub synchronization so every new APK release and repository update appears automatically.

### Highlights

- **Interactive Demos** — Live cover-driven Material colour engine, karaoke/fluid/bounce word-synced lyrics, draggable 15-band equalizer with crossfade curve, and stream quality switcher.
- **Live GitHub Sync** — Automatically fetches latest Android APK builds, release notes, star counts, and commit activity directly from [`prxshxnt-dev/Swarr`](https://github.com/prxshxnt-dev/Swarr) with rate-limit fallback.
- **Audio Add-ons & Privacy** — Dedicated documentation pages for the HTTP Audio Add-ons contract (`/addons/`) and plain-language privacy policy (`/privacy/`).
- **SEO & Social Cards** — Dynamic `sitemap.xml`, `robots.txt`, OpenGraph/Twitter large preview cards, and Schema.org JSON-LD (`SoftwareApplication`, `WebSite`, `FAQPage`).

---

## Screenshots

| Home & Discover | The Player | Synchronized Lyrics | 7 Player Styles |
| :---: | :---: | :---: | :---: |
| <img src="public/assets/aistudio/IMG_20261127_172922_749_473b90fd.jpg" alt="Swarr home screen" width="190" /> | <img src="public/assets/aistudio/IMG_20261127_172923_215_97ff3002.jpg" alt="Swarr player modes" width="190" /> | <img src="public/assets/aistudio/IMG_20261127_172923_155_5943a5a2.jpg" alt="Swarr synchronized lyrics" width="190" /> | <img src="public/assets/aistudio/IMG_20261127_172934_753_49edc5a6.jpg" alt="Swarr player background styles" width="190" /> |
| Mood chips, picks & floating glass dock | Song, Video & Music Flow tinted by cover | Word-timed lyrics & tap-to-seek | Follow theme, Gradient, Blur & Glow |

---

## Project Structure

```text
.
├── api/
│   ├── releases.js        # Live GitHub Releases, stars & commit sync (with HTML/Atom fallback)
│   └── contributions.js   # Live GitHub contribution graph sync for @prxshxnt-dev
├── public/
│   ├── addons/            # Audio Add-ons HTTP protocol documentation
│   ├── privacy/           # Plain-language privacy policy
│   ├── img/               # Brand mark, badges, and demo cover artwork
│   ├── robots.txt         # Search crawler directives
│   └── sitemap.xml        # Sitemap template served with dynamic origin
├── src/
│   ├── App.tsx            # Root React application and client meta sync
│   ├── audify-runtime.js  # Interactive UI demos, scroll rail & live GitHub polling
│   ├── audify.css         # Design system and responsive layout styles
│   └── markup.ts          # Main page markup
├── index.html             # Entry HTML with SEO meta tags & Schema.org JSON-LD
└── server.js              # Express server (Vite middleware in dev, static + SEO injection in prod)
```

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (or 20+ recommended)
- **npm**

### Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure optional environment variables**
   ```bash
   cp .env.example .env
   ```
   | Variable | Required | Description |
   | --- | :---: | --- |
   | `GITHUB_TOKEN` | No | Personal access token to increase GitHub API rate limits for `/api/releases`. |
   | `APP_URL` | No | Public base URL (e.g. `https://swarr.app`) for canonical, OpenGraph, and sitemap URLs. |

3. **Start the development server**
   ```bash
   npm run dev
   ```
   The site runs at `http://localhost:3000`.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Express + Vite development server on port `3000`. |
| `npm run build` | Builds the production frontend bundle into `dist/`. |
| `npm run start` | Serves the production build via `server.js`. |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`). |

---

## Creators & License

Made with care by **Sachit** and [**Prashant (`@prxshxnt-dev`)**](https://github.com/prxshxnt-dev).

Released under the [GNU General Public License v3.0 (GPL-3.0)](https://github.com/prxshxnt-dev/Swarr/blob/main/LICENSE).  
*Swarr is not affiliated with or endorsed by YouTube, Google, Spotify, or any featured artist or label. Cover artwork is shown solely to illustrate the player.*
