# Recorded audio

Put one clip per phrase here, named by the phrase id in `src/data/phrases.ts`:

| File | What | Required |
|---|---|---|
| `<id>.mp3` | Korean at natural speed | yes |
| `<id>.slow.mp3` | Korean, spoken slowly and naturally | no (otherwise the normal clip is slowed) |
| `<id>.en.mp3` | the English drill cue (`cue`, or `en` when there is no cue) | no (otherwise the device's English voice reads it) |

Use mono MP3 at 64–96 kbps, with silence trimmed from both ends. `manifest.json` is rebuilt from this folder on every `npm run dev` and `npm run build`, so don't edit it by hand.
