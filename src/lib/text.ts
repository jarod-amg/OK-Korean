export const esc = (s: unknown): string =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const HANGUL_RUN = /[ᄀ-ᇿ㄰-㆏가-힣]+(?:[\s,/.()-]*[ᄀ-ᇿ㄰-㆏가-힣]+)*/g;

/** Escape text and mark each run of Hangul as Korean, so screen readers switch voice. */
export const markKo = (s: string): string => esc(s).replace(HANGUL_RUN, (m) => `<span lang="ko">${m}</span>`);
