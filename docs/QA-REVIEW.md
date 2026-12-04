# QA fixes: review and status

This reviews each suggested fix in [QA.md](../QA.md) against the new stack (Vite, vite-plugin-pwa, Capacitor and ts-fsrs). For each one it says whether the suggestion holds up, what changed, and where it stands.

**Verdicts:** *Agree* means the fix was done as suggested. *Revised* means it was done differently, for the reason given. *Partly* means part of it needs recordings or a real device.

| # | Issue | Verdict | What was done | Status |
|---|---|---|---|---|
| 1 | Silent with no voices | Revised | The app now waits up to 2 s for voices, then shows a warning that names the problem: no speech engine, no voices, or no Korean voice. A failed phrase shows a message. Recorded clips play first, from `public/audio/<id>.mp3`, and the device voice is only the fallback. **Change:** a separate slow recording is optional (`<id>.slow.mp3`). Without one, the normal clip plays slower with its pitch kept, which halves the recording work. | Done in code; recordings still needed |
| 2 | Phrase list gives answers away | Agree | In the quiz and drill the list shows only "Phrase N" and strength bars. "Show Hangul" off now blurs the list too. | Done |
| 3 | Listen quiz starts silent | Revised | Tapping the tab, a unit or "Next sound" plays the phrase straight away. The button says "Play" until the sound has been heard, and the answers stay locked until then. **Change:** when the app reopens on the quiz it can't autoplay, because browsers block sound before a tap, so it waits on the "Play" button. The answers also unlock if playback fails, so the learner is never stuck. | Done |
| 4 | Play below the fold | Agree | Speed, voice and the toggles moved into a Settings dialog. The header shrank from 307–350 px to 150–166 px. The controls sit right under the Korean and stick to the bottom of the card on phones. Play now ends at 525 px (1366×657), 523 px (720×800) and 558 px (390×664). | Done |
| 5 | Focus lost after every action | Agree | Every control has a stable key, and focus returns to the same control after each update. After answering, focus moves to "Next sound". | Done |
| 6 | Space and Ctrl+S hijacked | Agree | Shortcuts are ignored when Ctrl, Cmd or Alt is held. Space on a focused button presses that button. | Done |
| 7 | Slow faster than Play | Agree | Slow is 65% of the slider speed, never below 0.4×. A unit test covers every speed. | Done |
| 8 | › ‹ don't play | Agree | Next and previous, including the arrow keys, play the new phrase. A setting turns this off. | Done |
| 9 | Same phrase twice in a row | Revised | **Change:** instead of a shuffled deck, ts-fsrs picks what's due first, and weaker phrases are more likely after that. The last two phrases are always excluded. A test runs 2,000 rounds with no repeats, and the browser check found 0 repeats in 40 rounds. | Done |
| 10 | Two right answers | Agree | Near-synonyms share a `group` and are never offered together (tested over 5,000 rounds). The English is specific: "Thank you (formal)" / "Thanks (friendly)", "Nice to meet you (very formal / friendly)", "How much is it?" / "How much is this one?". The drill answer screen shows "Also right: …". | Done |
| 11 | Shadow ×3 gives no cue | Agree | Shows "Listen (1 of 3)", then "Your turn… (1 of 3)" with the countdown bar. The button becomes Stop while it runs. | Done |
| 12 | Low contrast | Agree | All the listed pairs now pass: dark romanization 8.5:1, white on Play 6.2:1, small red text 5.6:1 (light) and 7.2:1 (dark), focus ring 17.8:1 (light), filled strength bars 4.3:1, empty bars have a 3.7:1 outline. | Done |
| 13 | Screen reader re-reads card | Agree | The card is no longer a live region. A hidden status line announces only short messages such as "Correct.", "Your turn, 1 of 3" and "Pick the meaning." | Done |
| 14 | Korean not marked `lang="ko"` | Agree | All Korean text is marked, including Korean inside English notes. A browser check found no unmarked Korean. | Done |
| 15 | Saved unit off-screen on phones | Agree | The current unit is centred on load and on change, and ‹ › buttons scroll the unit line. | Done |
| 16 | Hands-free stops on lock | Partly | The hint now says "keep the screen on" unless the app is running natively with every Korean and English clip recorded. Recorded clips play as media. The iOS project uses the `.playback` audio session with the `audio` background mode. Hands-free still marks phrases as met but doesn't change the review schedule, since nothing is graded. | Needs recordings and an on-device test |
| 17 | No "sounds like" hints | Agree | Added a "Sounds like" line to 13 phrases. Beyond the four in QA, it covers 처음 뵙겠습니다, 잘 먹겠습니다, 잘 먹었습니다, 맵지 않게, 만 원이에요, 다른 색 있어요?, 봉투 필요 없어요, 감사합니다 and 죄송합니다. | Done |
| 18 | Phrase and note fixes | Agree | "For here" is now 먹고 갈게요, and the note mentions 여기서 먹을 거예요. The 죄송합니다 note now says 미안해요 is "less formal". The drill speaks natural cues such as "What do you say before a meal?" (a new `cue` field). | Done |
| 19 | Review empty state and stale hint | Agree | Review has its own empty message, and every mode sets its own hint. | Done |
| 20 | Settings change empties the drill bar | Agree | The countdown bar works out its position from the start time, so a redraw no longer resets it. Settings only redraw what they affect. | Done |
| 21 | Reset never times out | Agree | Reset moved into Settings, with "Yes, clear it" and "Cancel". It goes back after 8 s, and "Progress cleared" goes away after 4 s. | Done |
| 22 | Selected tab and unit not announced | Agree | Tabs use `aria-selected` and arrow-key switching. The unit and the list item use `aria-current`. | Done |
| 23 | No fading or review dates | Revised | **Change:** FSRS-7 (ts-fsrs) replaces the fixed 1/2/4/8-day plan. It sets a due date for each phrase from that phrase's own history, and strength drops a bar once a phrase is overdue. Progress from the old app carries over: each phrase's old level becomes a card that is due now. | Done |
| 24 | Review always says "weakest 15" | Agree | The Review stop shows the real "N due" or "N to review", and its ring fills with the share of phrases you've met that aren't due. | Done |
| 25 | Quiz score is lifetime only | Agree | Shows this session's score and streak beside the all-time total. | Done |
| 26 | No quiz or drill shortcuts | Agree | 1–4 answer, N next, Space play or start, S slow, Y/N grade. | Done |
| 27 | Waveform stops short | Agree | The bars spread across the full width. | Done |
| 28 | Heavy font hurts readability | Agree | Phrases use Noto Sans KR (variable, bold). Black Han Sans is kept for the title and station numbers. | Done |
| 29 | Chrome loses an utterance | Agree | Each utterance stays referenced until it ends. | Done; untested with real voices |
| 30 | Stop then start drops a phrase | Agree | The app cancels only when something is speaking or queued, and the next phrase starts 30 ms later. | Done; untested with real voices |
| 31 | Old browsers lose all colours | Agree | Plain colours (light and dark) come first, and `light-dark()` only applies inside `@supports`. | Done |
| 32 | Dark dropdown text | Agree | The option colours and background are set explicitly. | Done |
| — | Microphone blocked in the artifact viewer | Note | Now that the app is self-hosted (PWA) and native (Capacitor), the microphone is available. Record-and-compare is a follow-up feature. | Next |

## Found during this review

- **No offline support or install.** Fixed with vite-plugin-pwa. The app shell and every recorded clip are precached, and font files are cached the first time they're used.
- **Fonts loaded from Google Fonts.** The app would break offline and in the native apps. Fonts are now bundled with Fontsource and never inlined. The CSS dropped from 636 KB to 140 KB.
- **Progress keys tied to list position** ("2-3"). Any edit to the content would have scrambled progress. Phrases now have stable ids (`thank-you`, `for-here` and so on), and old progress migrates once.
- **No tests.** 22 unit tests (Vitest) now cover content integrity, scheduling, no-repeat, synonym-safe options, storage migration and slow speed. CI runs them on every push.
