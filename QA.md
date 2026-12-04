# QA findings: Korean by Ear

I tested the app in Chromium at laptop, 720px-pane and phone widths, in light and dark mode. The test container had no real voices, so a fake speech engine logged every phrase the app tried to play. I also reviewed the code and the Korean content.

## High priority

1. **The app goes silent when no voices are installed, with no warning.** Play does nothing and no message appears. The warning only shows when some voices exist but none are Korean.
   *Fix:* check for voices for about 2 seconds after the page loads and warn if there are none. Also show a message when a phrase fails to play. For the same audio on every device, ship recorded MP3s for each phrase (normal and slow) and only fall back to the device voice.
2. **The phrase list gives away the answers.** In the Listen quiz and Speak drill, the list beside the card shows every phrase in Korean and English. For example, the prompt "Hello" sits next to "안녕하세요 / Hello". Turning off "Show Hangul" blurs only the card, not the list.
   *Fix:* in the quiz and drill, hide the list or show only the strength bars. Make "Show Hangul" apply to the list too.
3. **The Listen quiz starts silent.** Opening the quiz or changing unit plays nothing, yet the button already says "Play again". All four answers can be picked before you've heard anything.
   *Fix:* play the first sound when the tab or unit is tapped. Label the button "Play" until the sound has been heard, and lock the answers until then.
4. **The Play button is below the fold almost everywhere.** Its bottom edge is at 823px on 1366×657 and 1440×780 laptops, 831px in a 720×800 pane, and 888px on a phone with about 664px visible. The blue header alone is 307–350px tall.
   *Fix:* move speed, voice and the toggles into a settings pop-up and make the unit line slimmer. Put the controls right under the Korean text, and pin them to the bottom of the screen on phones.
5. **Keyboard focus is lost after every action.** Pressing Enter on › sends focus back to the top of the page, because the whole screen is rebuilt each time.
   *Fix:* put focus back on the same control after each update, or update only the parts that changed.

## Medium

6. **The Space key is hijacked.** With focus on a button, Space plays the current phrase instead of pressing that button. Ctrl+S also plays the phrase slowly.
   *Fix:* ignore shortcuts when focus is on a button, or when Ctrl, Cmd or Alt is held.
7. **Slow can be faster than Play.** Slow is fixed at 0.55×, so with the speed slider at 0.5, Slow is the faster of the two.
   *Fix:* make Slow a share of the slider speed, for example 65% of it, with a floor around 0.4.
8. **› and ‹ don't play the new phrase,** although tapping a phrase in the list does.
   *Fix:* play automatically on next and previous, including the arrow keys, with a setting to turn it off.
9. **The same phrase comes up twice in a row.** The quiz repeated the previous phrase 7 times in 40 rounds, and the drill picks phrases the same way.
   *Fix:* never repeat the last one or two phrases. Better still, go through a shuffled deck that favours weak phrases.
10. **Some questions have two right answers.**
    - "Thank you" and "Thanks" were offered together in 5 of 40 rounds.
    - The two "Nice to meet you" phrases have the same risk.
    - In Review mix, so do "How much is it?" / "How much is this?" and 여기요 / 잠깐만요, which both translate as "Excuse me".
    - In the drill, the prompt "Thank you" fits either 감사합니다 or 고마워요.

    *Fix:* mark near-synonyms so they never appear as options together, and make the English cues specific, such as "Thank you (formal)" and "Thanks (friendly)". On the drill answer screen, also show the other accepted answer.
11. **Shadow ×3 gives no cue.** It plays the phrase three times about 2 seconds apart, but nothing on screen changes: no "your turn", no counter and no stop button.
    *Fix:* show "1 of 3, your turn" with the drill's countdown bar, and make the button a Stop button while it runs.
12. **Some text and markers are too low-contrast to read comfortably (below the WCAG AA standard).**
    - Dark mode: romanization is 2.4:1 against its background, and the white "Play" label is 2.8:1.
    - Light mode: the red drill instruction is 4.2:1 (it needs 4.5:1), the yellow focus ring is 1.8:1 on white (it needs 3:1), and the strength bars are 1.8:1 when filled and 1.4:1 when empty.

    *Fix:* use a lighter blue for romanization in dark mode, a darker red behind white text and for small red text, a dark edge on the focus ring in light mode, and darker amber strength bars with a visible empty state.
13. **Screen readers re-read the whole card on every click.**
    *Fix:* announce only short status lines, such as "Correct" or "Your turn".
14. **Korean text outside the main card isn't marked as Korean.** This covers the phrase list, subtitle, unit labels and notes, so screen readers read it with an English voice.
    *Fix:* mark that text as Korean (`lang="ko"`).
15. **The saved unit can be off-screen on phones.** If you reopen the app on Shopping, its stop on the unit line sits at 606–704px on a 390px-wide screen.
    *Fix:* scroll the current unit into view on load, and add arrow buttons to the unit line.
16. **Hands-free stops when a phone locks.** Browser speech stops when the screen locks or the browser goes to the background, but the hint says it's good for walks. Hands-free runs also never update progress.
    *Fix:* for now, change the hint to "keep the screen on". The real fix is the recorded audio from item 1, played as normal media, which keeps going when the phone is locked. Then decide whether hands-free runs should count as practice.
17. **There are no hints where Korean sounds different from its romanization.** The standard romanization doesn't show tensed consonants:
    - 몇 시 sounds like myeot-ssi
    - 몇 개요 sounds like myeot-kkae-yo
    - 할게요 sounds like hal-kke-yo
    - 먹을 거예요 sounds like meo-geul kkeo-ye-yo

    *Fix:* add a "sounds like" line to these phrases.
18. **A few phrases and notes need changes.**
    - For "For here", café staff more often hear 먹고 갈게요 (meokgo galgeyo) than 여기서 먹을 거예요.
    - The 죄송합니다 note should describe 미안해요 as "less formal" rather than "softer".
    - Drill prompts like "Said before eating" sound odd when spoken. "What do you say before a meal?" works better.

## Low / polish

19. Review mix in Learn with nothing practised yet says "Pick a unit on the line above to start", and the hint above still shows the Listen quiz text. *Fix:* write a proper empty message for Review mix, and update the hint in every mode.
20. Changing a setting during the drill countdown empties the yellow bar while the countdown keeps running. *Fix:* don't redraw the card for settings changes.
21. "Click again to confirm reset" never times out, and "Progress cleared" stays on screen forever. *Fix:* revert after a few seconds and add a Cancel option.
22. Screen readers aren't told which tab or unit is selected. *Fix:* mark the selected tab and the current unit.
23. Strength never fades and no review dates are set. While most phrases are still at zero strength, Review mix is mostly Greetings. *Fix:* store when each phrase was last practised and schedule reviews at 1, 2, 4 and 8 days, with due phrases first.
24. The Review mix stop always says "your weakest 15" and its progress ring never fills. *Fix:* show the real count.
25. The quiz score is a lifetime total. *Fix:* add a score and streak for the current session.
26. The quiz and drill have no keyboard shortcuts. *Fix:* 1–4 to answer, N for next, Space to start or replay, Y/N to grade.
27. On wide screens the waveform stops short of the card's right edge. *Fix:* spread the bars across the full width.
28. The heavy display font makes Korean letter shapes harder for beginners to read. *Fix:* use a plain bold font for the phrase and keep the display font for decoration.

## Risks not tested (no real voices in the test environment)

29. Chrome can lose a phrase partway through, so the app never hears that it finished. It then waits 4+ seconds on its backup timer, which drags out Shadow and the drill. *Fix:* keep a reference to the phrase being spoken until it ends.
30. Stopping one phrase and instantly starting the next can drop the new one on some Safari and Chrome versions. *Fix:* only stop if something is playing, or start the next phrase after a short delay.
31. In older browsers (Safari before 17.5, Chrome before 123), all the colours fail to load and the header becomes white text on white. *Fix:* add plain fallback colours.
32. In dark mode the open voice dropdown may show dark text on a dark background. *Fix:* set the dropdown list's background colour as well.

## A limit of the artifact viewer

The Claude artifact viewer blocks the microphone, so the app can't hear the learner. Pronunciation scoring or record-and-compare would need the app hosted outside the viewer.
