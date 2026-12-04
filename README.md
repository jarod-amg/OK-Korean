# OK Korean (Korean by Ear)

An audio-first app for English speakers learning spoken Korean. It is a single HTML file with no build step: open `index.html` in Chrome, Edge or Safari.

## What it does

- **8 units, 69 phrases:** greetings, meeting people, café, restaurant, getting around, numbers and time, shopping and small talk. A **Review mix** gathers your 15 weakest phrases.
- **Learn:** play a phrase, play it slowly, or use **Shadow ×3**, which plays it three times with gaps for you to repeat aloud. Tap any word to hear it alone. Each phrase shows romanization, the English meaning and a usage note.
- **Listen quiz:** hear the Korean, then pick the English meaning from four options.
- **Speak drill:** hear the English, say the Korean aloud, then hear the answer twice and mark how you did. **Hands-free** runs it like an audio lesson.
- **Settings:** speed, voice, romanization on or off, and a Hangul-hidden mode for practising by ear.

Progress is stored in the browser (`localStorage`).

## Audio

Audio uses the device's built-in Korean voice through the browser's Web Speech API. Without a Korean voice installed, nothing plays in Korean.

- **iPhone or Mac:** Settings › Accessibility › Spoken Content › Voices › Korean
- **Windows:** Settings › Time & language › Speech › Add voices › Korean
- **Android:** Google Text-to-speech › Install voice data › Korean

## Known issues

See [QA.md](QA.md) for the QA findings and suggested fixes.
