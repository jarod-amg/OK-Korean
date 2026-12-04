// Lists the recorded clips in public/audio so the app knows which phrases have them.
// Run automatically before every build and dev server start.
import { readdirSync, writeFileSync } from "node:fs";

const dir = new URL("../public/audio/", import.meta.url);
const out = {};
for (const f of readdirSync(dir)) {
  const m = /^([a-z0-9-]+?)(\.slow|\.en)?\.mp3$/.exec(f);
  if (!m) continue;
  const v = m[2] === ".slow" ? "s" : m[2] === ".en" ? "e" : "n";
  (out[m[1]] ??= []).push(v);
}
for (const k of Object.keys(out)) out[k].sort();
writeFileSync(new URL("manifest.json", dir), JSON.stringify(out, null, 0) + "\n");
console.log(`audio manifest: ${Object.keys(out).length} phrases with recordings`);
