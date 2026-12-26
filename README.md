# CreatorOS AI

Mobile-first AI-powered creator operating system built with **React + TypeScript + Vite + Tailwind CSS**, ready for **Cloudflare Pages**.

## What Was Upgraded
The previous single-file prototype (`index.html`, archived safely in `website-files/legacy-index.html` alongside `website-files/index.html`) has been upgraded into a modular 17-page application with automatic `localStorage` migration (`creatoros_channels`, `creatoros_projects`, and `creatoros_v01`).

### Pages & Features
1. **Dashboard** — Bento layout, animated counters, quick actions, recent projects, real activity feed, marquee.
2. **AI Agents** — 14 specialized agents with category filters, runner modal, honest live BYOK vs checklist status, and run history.
3. **Content Discovery** — Niche/topic/trend/competitor/keyword worksheets without fabricated market stats.
4. **Niche Research** — Structured niche validation framework across YouTube, TikTok, Facebook, and Instagram.
5. **Content Studio** — Preserved Channels CRUD, 14-step production pipeline, package builder, and Production Queue.
6. **Script Generator** — Editable scripts with hook, pacing, duration, tone, language, save, and `.md` export.
7. **Image Generator** — Prompt builder, style presets, reference preview, and free community **AI Horde** generation.
8. **Video Generator** — Scene-by-scene text-to-video / image-to-video shot lists & camera prompts.
9. **Voice Generator** — Free browser Web Speech preview + BYOK **ElevenLabs** playable/downloadable MP3.
10. **Video Editor** — Local video/audio preview, reorderable scene timeline, overlay editor, `.srt` subtitle & JSON export.
11. **Thumbnail Studio** — Real HTML5 Canvas designer (YouTube 16:9, Shorts/TikTok 9:16, Facebook) with PNG export.
12. **Social Media** — Multi-platform caption/hashtag drafts and handoff to the Content Calendar.
13. **Automation Workflows** — 5 reusable templates (YouTube, Shorts, TikTok Affiliate, Facebook, Educational) with approval gates, pause/resume, retry, and execution logs.
14. **Content Calendar** — Month, Week, and Day views with full CRUD.
15. **Analytics** — Charts of real local workspace data only (no invented views or revenue).
16. **AI Tools & Integrations** — Free-first provider marketplace with verified limits (`2026-12-22`).
17. **Settings** — Dark/light theme, provider priority, browser-only BYOK API keys, JSON backup export/import, and reset.

## Local Development
```bash
npm install
npm run dev
```

## Build & Deploy to Cloudflare Pages
### Option A — GitHub Integration (Recommended for Android/Mobile)
1. Push this repo to GitHub.
2. In Cloudflare Pages → **Connect to Git** → select `creatoros-ai`.
3. Set:
   - **Framework preset**: Vite
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Deploy. `public/_redirects` handles SPA routing automatically.

### Option B — Direct ZIP Upload
Run `npm run build` and upload the contents of the `dist/` folder directly in Cloudflare Pages.

## Install on Android (PWA)
Once deployed to Cloudflare Pages (HTTPS), open the site in Chrome on Android → menu (**⋮**) → **Install app** or **Add to Home screen** for a standalone mobile-first experience.

## Optional Cloudflare Worker AI Proxy
If you later want server-side API keys or Cloudflare Workers AI (`10,000 Neurons/day` free tier), see:
- `workers/ai-proxy.example.js` — optional OpenAI-compatible Worker proxy (not bundled into `dist/`).
- `.env.example` — example variable names (never commit real secrets).

## Security & Free-First Notes
- No API keys are hardcoded in the repository or JS bundle.
- Optional BYOK keys entered in **Settings** stay inside your browser's `localStorage` and are excluded from JSON backup exports.