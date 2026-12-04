# Plan: from one HTML file to a shippable app

## Where it started

The app was a single `index.html` of 389 lines with plain JavaScript and no build step. Audio came from the device's speech engine, and progress was saved in `localStorage` under keys tied to list position. QA logged 32 issues. Most of them traced back to four root causes:

1. Audio depended on the device's voice.
2. The whole screen was rebuilt on every tap.
3. There was no install, offline use or store build.
4. There was no real review scheduling.

## Target stack

| Layer | Choice | Why |
|---|---|---|
| Build and dev server | [Vite](https://github.com/vitejs/vite) 8, TypeScript | Splits the app into modules with types and tests, keeps the plain web-tech approach, and needs no UI framework. |
| Offline and install | [vite-pwa/vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa) 2 | Adds a service worker and web app manifest, so the app can be installed from the browser and works offline, recordings included. |
| iOS and Android | [ionic-team/capacitor](https://github.com/ionic-team/capacitor) 9 | Wraps the same `dist/` build in native apps. Recorded audio plays as media, so it keeps going when the screen locks. |
| Review scheduling | [open-spaced-repetition/ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) 6 (FSRS-7) | Gives each phrase a due date based on how well you know it. |
| Tests | Vitest + jsdom | Unit tests for the parts that hold the logic. |

**Node 24 is required** (see `.nvmrc`), because Capacitor 9 and ts-fsrs 6 need it.

## Code layout

```
index.html            page shell (header, tabs, card, list, settings dialog)
src/main.ts           boot: fonts, styles, FSRS, audio, service worker
src/styles.css        all styles, with plain-colour fallbacks
src/data/phrases.ts   course content with stable ids, cues, sounds-like, synonym groups
src/lib/srs.ts        ts-fsrs wrapper: grade, strength, recall, legacy migration
src/lib/deck.ts       what to practise next, Review pool, quiz answer choices
src/lib/audio.ts      recorded clips first, speech engine fallback, voice checks
src/lib/store.ts      saved state, validation, migration from the old app
src/lib/text.ts       escaping, marking Korean text as lang="ko"
src/ui/app.ts         rendering, focus handling, actions, keyboard
public/audio/         recordings + manifest.json (built by scripts/audio-manifest.mjs)
ios/, android/        Capacitor native projects
resources/icon.png    source for native icons and splash screens (@capacitor/assets)
tests/                Vitest unit tests
```

## Phases

### Phase 1: Foundation (this PR)
- [x] Vite + TypeScript project, with the single file split into the modules above
- [x] Stable phrase ids, and a one-time migration of progress saved by the old app
- [x] ts-fsrs scheduling for the quiz and drill, a "due first" Review stop, and fading strength
- [x] PWA: manifest, icons, offline precache, cached fonts
- [x] Capacitor iOS and Android projects, native icons and splash, iOS background audio settings
- [x] Every QA fix that doesn't need recordings or a device (see [QA-REVIEW.md](QA-REVIEW.md))
- [x] Unit tests and CI

### Phase 2: Recorded audio (decision needed: who records)
- Record each phrase as `public/audio/<id>.mp3`. Slow (`<id>.slow.mp3`) and English drill cues (`<id>.en.mp3`) are optional. The manifest updates on every build.
- Options: a native speaker (best quality, a few hours for 69 phrases, about 210 clips with slow and cues), or a neural text-to-speech service (fast and cheap, slightly less natural). Either way the app needs no code changes.
- Encode mono 64–96 kbps MP3 and trim silence. 69 phrases are about 1–2 MB.

### Phase 3: On-device testing
- iOS: open `npm run cap:ios` in Xcode and run on a phone. Check that audio plays with the silent switch on and that hands-free keeps going with the screen locked.
- Android: open `npm run cap:android` in Android Studio. Check playback with the screen locked. If the WebView pauses, add a small foreground media plugin.
- Real Korean voices on Chrome, Safari and Edge, for the untested risks 29 and 30 in QA.

### Phase 4: Ship
- Set the final `appId` in `capacitor.config.ts` (a reverse domain you own; it can't change after the first upload), then run `npx cap sync`.
- Apple Developer and Google Play accounts, signing, store listings, screenshots, and a privacy policy (the app collects nothing, and progress stays on the device).
- Web: deploy `dist/` to any static host (GitHub Pages, Netlify, Cloudflare Pages) for the installable PWA.

### Later
- Record-and-compare speaking practice, now that the microphone is available outside the artifact viewer (Capacitor microphone permission plus MediaRecorder).
- Sync progress across devices.
- More units, using the same phrase format. Content only, with no code changes.

## Day-to-day commands

```bash
npm install
npm run dev          # local dev server
npm test             # unit tests
npm run build        # type-check + production build into dist/
npm run cap:ios      # build, sync and open Xcode
npm run cap:android  # build, sync and open Android Studio
```
