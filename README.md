# OK Korean (Korean by Ear)

An audio-first app for English speakers learning spoken Korean. It runs on the web as an installable app that works offline, and on iOS and Android through Capacitor.

## What it does

- **8 units, 69 phrases:** greetings, meeting people, café, restaurant, getting around, numbers and time, shopping, and small talk.
- **Learn:** play a phrase, play it slowly, or use **Shadow ×3**, which plays it three times and gives you a turn to repeat it after each. Tap any word to hear it alone. Each phrase shows romanization, a "sounds like" hint where the pronunciation differs, the English meaning, and a usage note.
- **Listen quiz:** hear the Korean, then pick the English meaning from four choices. Only one choice can be right.
- **Speak drill:** hear an English cue, say the Korean aloud, hear the answer twice, then mark how you did. **Hands-free** runs it like an audio lesson.
- **Review:** spaced repetition (FSRS) puts each phrase on its own schedule. The Review stop gathers whatever is due.
- **Settings:** speed, voice, romanization, a Hangul-hidden mode for practising by ear, and autoplay.

Progress is saved on the device.

## Develop

Requires Node 24 (`nvm use`).

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build    # outputs dist/
```

Native apps: `npm run cap:ios` (Xcode) or `npm run cap:android` (Android Studio).

## Audio

Recorded clips in `public/audio/<id>.mp3` play first. Phrase ids are in `src/data/phrases.ts`. Phrases without a clip use the device's Korean voice. If the device has no Korean voice, add one:

- **iPhone or Mac:** Settings › Accessibility › Spoken Content › Voices › Korean
- **Windows:** Settings › Time & language › Speech › Add voices › Korean
- **Android:** Google Text-to-speech › Install voice data › Korean

## Docs

- [docs/PLAN.md](docs/PLAN.md): the stack, code layout and roadmap to the stores
- [docs/QA-REVIEW.md](docs/QA-REVIEW.md): status of every QA finding
- [QA.md](QA.md): the original QA report
