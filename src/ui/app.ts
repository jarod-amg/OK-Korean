import { ALL, UNITS, REVIEW, alternatives, type Phrase } from "../data/phrases";
import * as audio from "../lib/audio";
import { pickNext, quizOptions, reviewPool, unitPool } from "../lib/deck";
import { grade, strength } from "../lib/srs";
import { load, save as persist, defaults, type Mode, type State } from "../lib/store";
import { esc, markKo } from "../lib/text";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const I = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>',
  slow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm1 9.4 3.2 3.2-1.4 1.4L11 13.2V7h2z"/></svg>',
  rep: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h9V4l5 5-5 5v-3H7a2 2 0 0 0-2 2v1H3v-1a4 4 0 0 1 4-4zm10 10H8v3l-5-5 5-5v3h9a2 2 0 0 0 2-2v-1h2v1a4 4 0 0 1-4 4z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z"/></svg>',
};

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const BARS = Array.from({ length: 40 }, (_, i) => `<i style="--h:${Math.round(25 + 70 * Math.sin((i / 39) * Math.PI) * (0.5 + rnd() * 0.5))};--d:${(rnd() * 0.5).toFixed(2)}"></i>`).join("");
const wave = () => `<div class="wave" aria-hidden="true">${BARS}</div>`;

// ---------- state ----------
let st: State = defaults();
const session = { right: 0, tries: 0, streak: 0, best: 0 };
let showKo = false;
let speakingNow = false;
/** Recently quizzed ids, so the same phrase never comes up twice in a row. */
const recent: string[] = [];
/** Sequence id: bumping it cancels any running multi-step audio (Shadow, drill). */
let seq = 0;

interface Listen { t: Phrase; opts: Phrase[]; ans: number | null; heard: boolean; playing: boolean }
let Q: Listen | null = null;

type DrillPhase = "idle" | "prompt" | "think" | "answer" | "grade";
let dr: { phase: DrillPhase; t: Phrase | null; start: number; secs: number } = { phase: "idle", t: null, start: 0, secs: 0 };

/** Shadow ×3 progress in Learn. */
let sh: { n: number; turn: boolean; start: number; secs: number } | null = null;

const save = () => persist(st);
const pool = () => unitPool(st.unit, st.cards, st.seen);
const cur = (): Phrase | undefined => {
  const p = pool();
  if (st.idx >= p.length) st.idx = 0;
  return p[st.idx];
};
const lvl = (id: string) => strength(st.cards[id]);
const touch = (x?: Phrase) => {
  if (x && !(x.id in st.seen)) {
    st.seen[x.id] = new Date().toISOString();
    save();
  }
};
const unitName = () => (st.unit < REVIEW ? UNITS[st.unit].name : "Review");
const unitPct = (ui: number) => {
  const ps = ALL.filter((x) => x.unit === ui);
  return Math.round((ps.reduce((s, x) => s + lvl(x.id), 0) / (ps.length * 5)) * 100);
};

let liveTimer = 0;
const announce = (msg: string) => {
  const el = $("live");
  el.textContent = "";
  clearTimeout(liveTimer);
  liveTimer = window.setTimeout(() => (el.textContent = msg), 60);
};

let noticeTimer = 0;
let flash = "";
const flashNotice = (msg: string) => {
  flash = msg;
  renderNotice();
  clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => {
    flash = "";
    renderNotice();
  }, 7000);
};

// ---------- audio wrappers ----------
const opts = (slow = false, onStart?: () => void) => ({ rate: st.rate, voice: st.voice, slow, onStart });
const failed = (r: audio.PlayResult) => {
  // When a voice warning is already showing, it explains the failure; don't stack a second message.
  if (r === "failed" && !noVoiceText()) flashNotice("That phrase couldn't play. Check that your sound is on, then try again.");
  return r;
};
const playP = (x: Phrase, slow = false, onStart?: () => void) => audio.playPhrase(x.id, x.ko, opts(slow, onStart)).then(failed);
const stopAll = () => {
  seq++;
  sh = null;
  audio.stop();
};

// ---------- rendering ----------
function strBars(id: string) {
  const n = lvl(id);
  return `<span class="str" role="img" aria-label="Strength ${n} of 5">${[1, 2, 3, 4, 5].map((k) => `<i class="${n >= k ? "f" : ""}"></i>`).join("")}</span>`;
}

function renderLine() {
  const rv = reviewPool(st.cards, st.seen);
  const met = ALL.filter((p) => p.id in st.seen || p.id in st.cards).length;
  const rvPct = met ? Math.round(((met - rv.due) / met) * 100) : 0;
  const rvLabel = rv.due ? `${rv.due} due` : met ? `${rv.phrases.length} to review` : "nothing yet";
  $("track").innerHTML =
    UNITS.map(
      (u, i) =>
        `<button class="stn" data-u="${i}" data-k="u-${i}" ${st.unit === i ? 'aria-current="step"' : ""}><span class="dot" style="--p:${unitPct(i)}"><b>${i + 1}</b></span><span class="nm">${esc(u.name)}</span><span class="pc"><span lang="ko">${u.ko}</span> · ${unitPct(i)}%</span></button>`,
    ).join("") +
    `<button class="stn" data-u="${REVIEW}" data-k="u-${REVIEW}" ${st.unit === REVIEW ? 'aria-current="step"' : ""}><span class="dot" style="--p:${rvPct}"><b>★</b></span><span class="nm">Review</span><span class="pc">${rvLabel}</span></button>`;
  updateScrollButtons();
}

function centerCurrentUnit() {
  const box = $("mtrack");
  const on = box.querySelector<HTMLElement>("[aria-current]");
  if (!on) return;
  box.scrollLeft = on.offsetLeft - box.clientWidth / 2 + on.offsetWidth / 2;
  updateScrollButtons();
}

function updateScrollButtons() {
  const box = $("mtrack");
  $("mleft").hidden = box.scrollLeft <= 2;
  $("mright").hidden = box.scrollLeft + box.clientWidth >= box.scrollWidth - 2;
}

function renderTabs() {
  document.querySelectorAll<HTMLButtonElement>("#tabs button").forEach((b) => {
    const on = b.dataset.m === st.mode;
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
  });
  $("card").setAttribute("aria-labelledby", "tab-" + st.mode);
}

function renderSide() {
  const p = pool();
  const rv = st.unit === REVIEW ? reviewPool(st.cards, st.seen) : null;
  const sub =
    st.unit < REVIEW
      ? `<span lang="ko">${UNITS[st.unit].ko}</span> · ${p.length} phrases`
      : rv!.due
        ? `${rv!.due} phrase${rv!.due === 1 ? "" : "s"} due now${rv!.due > p.length ? `, showing the first ${p.length}` : ""}`
        : p.length
          ? `Nothing due. Your ${p.length} least-remembered phrases.`
          : "";
  let body: string;
  if (!p.length) body = `<p class="empty">Nothing here yet. Play phrases in any unit and they'll gather here for review.</p>`;
  else if (st.mode === "learn") {
    const hide = !st.han ? " veil" : "";
    body = `<ul class="list">${p
      .map(
        (x, i) =>
          `<li><button data-i="${i}" data-k="i-${i}" ${i === st.idx ? 'aria-current="true"' : ""}><span class="k${hide}" lang="ko">${esc(x.ko)}</span><span class="e">${esc(x.en)}</span>${strBars(x.id)}</button></li>`,
      )
      .join("")}</ul>`;
  } else {
    // In the quiz and drill the list would give the answers away: show strength only.
    body = `<p class="sub">Phrase list hidden during practice so it can't give away answers.</p><ul class="list">${p
      .map((x, i) => `<li><div class="row"><span class="e">Phrase ${i + 1}</span>${strBars(x.id)}</div></li>`)
      .join("")}</ul>`;
  }
  $("side").innerHTML = `<h2>${esc(unitName())}</h2><p class="sub">${sub}</p>${body}`;
}

const koWords = (x: Phrase, cls = "") =>
  `<div class="ko${cls}" lang="ko">${x.ko
    .split(" ")
    .map((w) => `<button data-w="${esc(w.replace(/[?!,]/g, ""))}" data-k="w-${esc(w)}" title="Hear this word" aria-label="Hear ${esc(w.replace(/[?!,]/g, ""))}">${esc(w)}</button>`)
    .join("")}</div>`;
const romLine = (x: Phrase) =>
  st.rom ? `<p class="rom">${esc(x.rom)}</p>${x.sounds ? `<p class="sounds">Sounds like <b>${esc(x.sounds)}</b></p>` : ""}` : "";
const timerBar = (start: number, secs: number, on: boolean) => {
  const el = on ? Math.min(secs, (performance.now() - start) / 1000) : 0;
  return `<div class="timer" aria-hidden="true"><i class="${on ? "run" : ""}" style="--dur:${secs}s;--delay:-${el.toFixed(2)}s"></i></div>`;
};

function learnView(): [string, string] {
  const x = cur();
  const p = pool();
  if (!x)
    return [
      `<p class="empty">Nothing to review yet. Play phrases in any unit and they'll gather here, with the ones due for review first.</p>`,
      "Review collects phrases you've met, starting with the ones due today.",
    ];
  const veiled = !st.han && !showKo;
  const shadowStep = sh
    ? `<p class="step">${sh.turn ? `Your turn: say it out loud (${sh.n} of 3)` : `Listen (${sh.n} of 3)`}</p>${timerBar(sh.start, sh.secs, sh.turn)}`
    : "";
  const html = `<div class="meta"><span>Phrase ${st.idx + 1} of ${p.length}</span><span>${esc(unitName())}</span></div>
  ${veiled ? `<div class="veil" aria-hidden="true">${koWords(x)}</div><button class="reveal" id="rev" data-k="rev">Show Korean text</button>` : koWords(x)}
  ${veiled ? "" : romLine(x)}
  ${wave()}
  <div class="ctrl main">
    <button class="btn" id="prev" data-k="prev" aria-label="Previous phrase">‹</button>
    <button class="btn pri" id="play" data-k="play">${I.play}Play</button>
    <button class="btn" id="slow" data-k="slow">${I.slow}Slow</button>
    ${sh ? `<button class="btn" id="shstop" data-k="shadow">${I.stop}Stop</button>` : `<button class="btn" id="shadow" data-k="shadow" aria-label="Shadow three times">${I.rep}<span class="lbl">Shadow </span>×3</button>`}
    <button class="btn" id="next" data-k="next" aria-label="Next phrase">›</button>
  </div>
  ${shadowStep}
  <p class="en">${esc(x.en)}</p>${x.note ? `<p class="note">${markKo(x.note)}</p>` : ""}`;
  return [html, "Tap a word to hear it alone. Shadow plays the phrase three times and gives you a turn to repeat it after each."];
}

function newListen() {
  const p = pool();
  const t = pickNext(p, recent, st.cards);
  if (!t) {
    Q = null;
    return;
  }
  recent.push(t.id);
  recent.splice(0, Math.max(0, recent.length - 5));
  Q = { t, opts: quizOptions(t, p), ans: null, heard: false, playing: false };
}

function listenPlay(slow = false) {
  if (!Q) return;
  const q = Q;
  q.playing = true;
  playP(q.t, slow).then(() => {
    q.playing = false;
    if (!q.heard) {
      q.heard = true;
      if (Q === q && st.mode === "listen") {
        renderCard();
        announce("Pick the meaning.");
      }
    }
  });
}

function listenView(): [string, string] {
  if (!Q) newListen();
  if (!Q)
    return [
      `<p class="empty">Nothing to quiz yet. Play phrases in any unit and they'll gather here for review.</p>`,
      "The quiz uses the phrases in the unit you pick.",
    ];
  const a = Q.ans !== null;
  const right = a && Q.opts[Q.ans!] === Q.t;
  const lock = !Q.heard && !a;
  const html = `<div class="meta"><span>What did you hear?</span><span class="score">
    <span>This session <b>${session.right}</b>/${session.tries}</span><span>Streak <b>${session.streak}</b></span><span>All time ${st.lifetime.right}/${st.lifetime.tries}</span></span></div>
  ${wave()}
  <div class="ctrl main"><button class="btn pri" id="lplay" data-k="lplay">${I.play}${Q.heard ? "Play again" : "Play"}</button><button class="btn" id="lslow" data-k="lslow">${I.slow}Slow</button></div>
  ${lock ? `<p class="step">Listen first. The answers unlock once you've heard it.</p>` : ""}
  <div class="opts${lock ? " locked" : ""}" role="group" aria-label="Answers">${Q.opts
    .map(
      (o, i) =>
        `<button class="opt ${a && o === Q!.t ? "ok" : ""} ${a && Q!.ans === i && o !== Q!.t ? "no" : ""}" data-o="${i}" data-k="o-${i}" ${a || lock ? "disabled" : ""}><kbd>${i + 1}</kbd><span>${esc(o.en)}</span></button>`,
    )
    .join("")}</div>
  ${
    a
      ? `<p class="result ${right ? "good" : "bad"}">${right ? "Correct." : `Not quite. It was “${esc(Q.t.en)}”.`}</p>${koWords(Q.t, " sm")}${romLine(Q.t)}${
          Q.t.note ? `<p class="note">${markKo(Q.t.note)}</p>` : ""
        }<div class="ctrl"><button class="btn go" id="lnext" data-k="lnext">Next sound ›</button></div>`
      : ""
  }`;
  return [html, "Listen without reading, then pick the meaning. Right answers push the next review further out; misses bring it back soon."];
}

function speakView(): [string, string] {
  const p = pool();
  if (!p.length)
    return [`<p class="empty">Nothing to drill yet. Play phrases in any unit and they'll gather here for review.</p>`, "The drill uses the phrases in the unit you pick."];
  const t = dr.t;
  const ph = dr.phase;
  const steps: Record<DrillPhase, string> = {
    idle: "Press start. You'll hear an English phrase, then have a few seconds to say it aloud in Korean.",
    prompt: "Listen…",
    think: "Your turn: say it in Korean, out loud.",
    answer: "Here's how it sounds. Repeat after it.",
    grade: "How did you do?",
  };
  const alts = t ? alternatives(t) : [];
  const showAns = t && (ph === "answer" || ph === "grade");
  const html = `<div class="meta"><span>Hear English, say it in Korean, then check</span><label style="display:flex;gap:8px;align-items:center" for="free"><input type="checkbox" id="free" data-k="free" ${st.free ? "checked" : ""}> Hands-free</label></div>
  ${t ? `<p class="big">${esc(t.cue ?? t.en)}</p>` : '<p class="big">Ready when you are.</p>'}
  <p class="step">${steps[ph]}</p>
  ${timerBar(dr.start, dr.secs, ph === "think")}
  ${showAns ? `${koWords(t!, " sm")}${romLine(t!)}${alts.length ? `<p class="also">Also right: ${alts.map((a) => `<span lang="ko">${esc(a.ko)}</span> (${esc(a.en)})`).join(", ")}</p>` : ""}` : ""}
  ${wave()}
  <div class="ctrl main">${
    ph === "grade"
      ? `<button class="btn go" id="gok" data-k="gok">I said it <kbd>Y</kbd></button><button class="btn" id="gno" data-k="gno">I missed it <kbd>N</kbd></button><button class="btn" id="again" data-k="again">${I.play}Hear again</button>`
      : ph === "idle"
        ? `<button class="btn pri" id="dstart" data-k="dstart">${I.play}Start drill</button>`
        : `<button class="btn" id="dstop" data-k="dstop">${I.stop}Stop</button>`
  }</div>`;
  const free = handsFreeLocked()
    ? "Hands-free runs on its own like an audio lesson, even with the screen locked. It doesn't change your review schedule."
    : "Hands-free runs on its own like an audio lesson. Keep the screen on: device voices stop when the phone locks. It doesn't change your review schedule.";
  return [html, st.free ? free : "Your device can't hear you here, so grade yourself honestly."];
}

/** Can hands-free keep going with the screen locked? Needs recorded Korean and English audio in the native app. */
function handsFreeLocked() {
  const ids = ALL.map((p) => p.id);
  const native = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  return native && audio.fullyRecorded(ids) && ids.every((id) => audio.hasClip(id, "e"));
}

function renderCard() {
  const [html, hint] = ({ learn: learnView, listen: listenView, speak: speakView } as const)[st.mode]();
  $("card").innerHTML = html;
  $("hint").textContent = hint;
  if (speakingNow) $("card").querySelector(".wave")?.classList.add("on");
}

function noVoiceText(): string {
  if (audio.fullyRecorded(ALL.map((p) => p.id))) return "";
  switch (audio.voiceStatus()) {
    case "no-engine":
      return "This browser has no speech engine, and some phrases have no recording yet, so they can't play. Try Chrome, Edge or Safari.";
    case "no-voices":
      return "No voices are installed on this device, so phrases without a recording can't play. Add a Korean voice: iPhone or Mac, Settings › Accessibility › Spoken Content › Voices › Korean. Windows, Settings › Time & language › Speech › Add voices › Korean. Android, Google Text-to-speech › Install voice data › Korean.";
    case "no-korean":
      return "No Korean voice was found on this device, so phrases without a recording may play in the wrong accent. Add one: iPhone or Mac, Settings › Accessibility › Spoken Content › Voices › Korean. Windows, Settings › Time & language › Speech › Add voices › Korean. Android, Google Text-to-speech › Install voice data › Korean.";
    default:
      return "";
  }
}

function renderNotice() {
  const msgs = [noVoiceText(), flash].filter((m, i, a) => m && a.indexOf(m) === i);
  $("notice").innerHTML = msgs.map((m) => `<p class="warn" role="status">${esc(m)}</p>`).join("");
}

function renderSettings() {
  ($("rate") as HTMLInputElement).value = String(st.rate);
  $("rateV").textContent = st.rate.toFixed(2) + "×";
  ($("romT") as HTMLInputElement).checked = st.rom;
  ($("hanT") as HTMLInputElement).checked = st.han;
  ($("autoT") as HTMLInputElement).checked = st.autoplay;
  const kv = audio.koreanVoices();
  const sel = $("voice") as HTMLSelectElement;
  sel.innerHTML = kv.length
    ? kv.map((v) => `<option value="${esc(v.name)}">${esc(v.name.replace(/Microsoft |Google |Online \(Natural\)/g, "").slice(0, 32))}</option>`).join("")
    : '<option value="">Device default</option>';
  if (st.voice && kv.some((v) => v.name === st.voice)) sel.value = st.voice;
  const n = audio.clipCount();
  $("voiceNote").textContent = n
    ? `${n} of ${ALL.length} phrases have studio recordings, which play instead of the device voice.`
    : "Phrases play with this device voice until recordings are added.";
  $("audioNote").textContent = n
    ? `Phrases with a recording play it; the rest use your device's Korean voice. Progress is saved on this device.`
    : `Audio comes from your device's built-in Korean voice for now. Progress is saved on this device.`;
}

let resetState: "idle" | "confirm" | "done" = "idle";
let resetTimer = 0;
function renderReset() {
  const box = $("resetBox");
  clearTimeout(resetTimer);
  if (resetState === "confirm") {
    box.innerHTML = `<span>Clear all progress on this device?</span><button type="button" class="btn pri" id="resetYes" data-k="resetYes">Yes, clear it</button><button type="button" class="btn" id="resetNo" data-k="resetNo">Cancel</button>`;
    resetTimer = window.setTimeout(() => {
      resetState = "idle";
      renderReset();
    }, 8000);
  } else if (resetState === "done") {
    box.innerHTML = `<span role="status">Progress cleared.</span>`;
    resetTimer = window.setTimeout(() => {
      resetState = "idle";
      renderReset();
    }, 4000);
  } else box.innerHTML = `<button type="button" class="link" id="reset" data-k="reset">Reset my progress</button>`;
}

/** Re-render and put keyboard focus back on the same control. */
function render(focusKey?: string) {
  const active = document.activeElement as HTMLElement | null;
  const key = focusKey ?? active?.dataset?.k;
  renderLine();
  renderTabs();
  renderSide();
  renderCard();
  renderNotice();
  save();
  if (key) {
    const el = document.querySelector<HTMLElement>(`[data-k="${CSS.escape(key)}"]`);
    if (el && !(el as HTMLButtonElement).disabled) el.focus({ preventScroll: true });
    else if (focusKey || !document.activeElement || document.activeElement === document.body) $("card").focus({ preventScroll: true });
  }
}

// ---------- actions ----------
function setUnit(u: number, autoplay: boolean) {
  stopAll();
  st.unit = u;
  st.idx = 0;
  Q = null;
  dr = { phase: "idle", t: null, start: 0, secs: 0 };
  showKo = false;
  recent.length = 0;
  render();
  centerCurrentUnit();
  if (autoplay && st.mode === "listen") listenPlay();
}

function setMode(m: Mode) {
  stopAll();
  st.mode = m;
  Q = null;
  dr = { phase: "idle", t: null, start: 0, secs: 0 };
  render();
  if (m === "listen") listenPlay();
}

function step(d: 1 | -1) {
  stopAll();
  const n = pool().length;
  if (!n) return;
  st.idx = (st.idx + d + n) % n;
  showKo = false;
  render();
  if (st.autoplay) {
    const x = cur();
    touch(x);
    if (x) playP(x);
  }
}

async function shadow(x: Phrase) {
  stopAll();
  const my = seq;
  touch(x);
  for (let n = 1; n <= 3; n++) {
    sh = { n, turn: false, start: 0, secs: 0 };
    renderCard();
    const r = await playP(x);
    if (my !== seq || r !== "done") break;
    const secs = Math.max(1.8, (x.ko.length * 0.26) / st.rate);
    sh = { n, turn: true, start: performance.now(), secs };
    renderCard();
    announce(`Your turn, ${n} of 3`);
    if (!(await audio.wait(secs * 1000)) || my !== seq) break;
  }
  if (my === seq) {
    sh = null;
    renderCard();
  }
}

function answer(i: number) {
  if (!Q || Q.ans !== null || !Q.heard) return;
  Q.ans = i;
  const ok = Q.opts[i] === Q.t;
  session.tries++;
  st.lifetime.tries++;
  if (ok) {
    session.right++;
    st.lifetime.right++;
    session.streak++;
    session.best = Math.max(session.best, session.streak);
  } else session.streak = 0;
  st.cards[Q.t.id] = grade(st.cards[Q.t.id], ok);
  touch(Q.t);
  render("lnext");
  announce(ok ? "Correct." : `Not quite. It was ${Q.t.en}.`);
  playP(Q.t);
}

function nextListen() {
  stopAll();
  newListen();
  render("lplay");
  listenPlay();
}

async function drill() {
  stopAll();
  const my = seq;
  const t = pickNext(pool(), recent, st.cards);
  if (!t) return;
  recent.push(t.id);
  recent.splice(0, Math.max(0, recent.length - 5));
  dr = { phase: "prompt", t, start: 0, secs: 0 };
  render();
  await audio.playCue(t.id, t.cue ?? t.en);
  if (my !== seq) return;
  const secs = Math.min(7, 2.5 + t.ko.length * 0.25);
  dr = { ...dr, phase: "think", start: performance.now(), secs };
  renderCard();
  announce("Your turn. Say it in Korean.");
  if (!(await audio.wait(secs * 1000)) || my !== seq) return;
  dr.phase = "answer";
  renderCard();
  if ((await playP(t)) === "stopped" || my !== seq) return;
  if (!(await audio.wait(900)) || my !== seq) return;
  if ((await playP(t, true)) === "stopped" || my !== seq) return;
  if (st.free) {
    touch(t);
    if (!(await audio.wait(1400)) || my !== seq) return;
    drill();
  } else {
    dr.phase = "grade";
    render("gok");
    announce("How did you do?");
  }
}

function gradeDrill(ok: boolean) {
  if (dr.phase !== "grade" || !dr.t) return;
  st.cards[dr.t.id] = grade(st.cards[dr.t.id], ok);
  touch(dr.t);
  drill();
}

// ---------- events ----------
function onClick(e: MouseEvent) {
  const b = (e.target as HTMLElement).closest<HTMLElement>("button,input");
  if (!b || b.closest("dialog") && !["reset", "resetYes", "resetNo"].includes(b.id)) return;
  const d = b.dataset;
  if (d.u !== undefined) return setUnit(+d.u, true);
  if (d.m) return setMode(d.m as Mode);
  if (d.i !== undefined) {
    stopAll();
    st.idx = +d.i;
    showKo = false;
    render();
    const x = cur();
    touch(x);
    if (x) playP(x);
    return;
  }
  if (d.w) {
    audio.playText(d.w, opts(false));
    return;
  }
  if (d.o !== undefined) return answer(+d.o);
  const x = cur();
  switch (b.id) {
    case "play":
      if (x) {
        stopAll();
        touch(x);
        renderSide();
        playP(x);
      }
      break;
    case "slow":
      if (x) {
        stopAll();
        touch(x);
        playP(x, true);
      }
      break;
    case "shadow":
      if (x) shadow(x);
      break;
    case "shstop":
      stopAll();
      render("shadow");
      break;
    case "next":
      return step(1);
    case "prev":
      return step(-1);
    case "rev":
      showKo = true;
      render("play");
      break;
    case "lplay":
      listenPlay();
      break;
    case "lslow":
      listenPlay(true);
      break;
    case "lnext":
      return nextListen();
    case "dstart":
      drill();
      break;
    case "dstop":
      stopAll();
      dr = { phase: "idle", t: null, start: 0, secs: 0 };
      render("dstart");
      break;
    case "gok":
      return gradeDrill(true);
    case "gno":
      return gradeDrill(false);
    case "again":
      if (dr.t) playP(dr.t);
      break;
    case "openSettings":
      renderSettings();
      ($("settings") as HTMLDialogElement).showModal();
      break;
    case "mleft":
    case "mright":
      $("mtrack").scrollBy({ left: (b.id === "mleft" ? -1 : 1) * $("mtrack").clientWidth * 0.7, behavior: "smooth" });
      break;
    case "reset":
      resetState = "confirm";
      renderReset();
      $("resetNo")?.focus();
      break;
    case "resetNo":
      resetState = "idle";
      renderReset();
      $("reset")?.focus();
      break;
    case "resetYes": {
      stopAll();
      const keep = { rate: st.rate, voice: st.voice, rom: st.rom, han: st.han, autoplay: st.autoplay, free: st.free, mode: st.mode, unit: st.unit };
      st = { ...defaults(), ...keep };
      Object.assign(session, { right: 0, tries: 0, streak: 0, best: 0 });
      Q = null;
      resetState = "done";
      renderReset();
      render();
      break;
    }
  }
}

function onChange(e: Event) {
  const t = e.target as HTMLInputElement;
  switch (t.id) {
    case "voice":
      st.voice = t.value;
      save();
      audio.playText("안녕하세요", opts());
      break;
    case "romT":
      st.rom = t.checked;
      save();
      renderCard();
      break;
    case "hanT":
      st.han = t.checked;
      showKo = false;
      save();
      renderCard();
      renderSide();
      break;
    case "autoT":
      st.autoplay = t.checked;
      save();
      break;
    case "free":
      st.free = t.checked;
      save();
      if (st.free && dr.phase === "idle") drill();
      else renderCard();
      $("free")?.focus();
      break;
  }
}

function onKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tgt = e.target as HTMLElement;
  if (/INPUT|SELECT|TEXTAREA/.test(tgt.tagName) || tgt.closest("dialog")) return;
  const onButton = tgt.tagName === "BUTTON";
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const space = k === " ";
  // Space on a focused button presses that button, as it should.
  if (space && onButton) return;
  if (tgt.closest("#tabs") && (k === "ArrowLeft" || k === "ArrowRight")) {
    const modes: Mode[] = ["learn", "listen", "speak"];
    const m = modes[(modes.indexOf(st.mode) + (k === "ArrowRight" ? 1 : 2)) % 3];
    e.preventDefault();
    setMode(m);
    $("tab-" + m).focus();
    return;
  }
  if (st.mode === "learn") {
    const x = cur();
    if (!x) return;
    if (space) {
      e.preventDefault();
      stopAll();
      touch(x);
      playP(x);
    } else if (k === "s") {
      stopAll();
      touch(x);
      playP(x, true);
    } else if (k === "ArrowRight" || k === "ArrowLeft") {
      if (tgt.closest(".metro")) return;
      e.preventDefault();
      step(k === "ArrowRight" ? 1 : -1);
    }
  } else if (st.mode === "listen" && Q) {
    if (space) {
      e.preventDefault();
      listenPlay();
    } else if (k === "s") listenPlay(true);
    else if (/^[1-4]$/.test(k)) answer(+k - 1);
    else if (k === "n" && Q.ans !== null) nextListen();
  } else if (st.mode === "speak") {
    if (space) {
      e.preventDefault();
      if (dr.phase === "idle") drill();
      else if (dr.phase === "grade" && dr.t) playP(dr.t);
    } else if (dr.phase === "grade" && (k === "y" || k === "n")) gradeDrill(k === "y");
  }
}

export function start() {
  st = load();
  document.addEventListener("click", onClick);
  document.addEventListener("change", onChange);
  document.addEventListener("keydown", onKey);
  $("rate").addEventListener("input", (e) => {
    st.rate = +(e.target as HTMLInputElement).value;
    $("rateV").textContent = st.rate.toFixed(2) + "×";
    save();
  });
  $("mtrack").addEventListener("scroll", updateScrollButtons, { passive: true });
  window.addEventListener("resize", updateScrollButtons);
  audio.onSpeaking((on) => (speakingNow = on, document.querySelectorAll(".wave").forEach((w) => w.classList.toggle("on", on))));
  audio.onVoices(() => {
    renderNotice();
    renderSettings();
  });
  renderSettings();
  renderReset();
  render();
  centerCurrentUnit();
}
