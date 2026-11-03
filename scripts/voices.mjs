// List voices, or set the default. Free.
// Usage: node voices.mjs [--mine] [--search word] [--language he]
//        node voices.mjs --set-default <voice id>
import { CARTESIA_VERSION, getKey, loadConfig, parseArgs, saveConfig } from "./common.mjs";

const { opts } = parseArgs(process.argv.slice(2));
const headers = { "X-API-Key": getKey("CARTESIA_API_KEY"), "Cartesia-Version": CARTESIA_VERSION };
async function fail(res) { console.error(`Cartesia ${res.status}: ${await res.text()}`); process.exit(1); }

if (opts["set-default"]) {
  const res = await fetch(`https://api.cartesia.ai/voices/${encodeURIComponent(opts["set-default"])}`, { headers });
  if (!res.ok) await fail(res);
  const v = await res.json();
  saveConfig({ ...loadConfig(), voice: v.id, voice_name: v.name });
  console.log(`Default voice: ${v.name} (${v.id})`);
  process.exit(0);
}

const q = new URLSearchParams({ limit: "100" });
if (opts.mine) q.set("is_owner", "true");
if (typeof opts.search === "string") q.set("q", opts.search);
const voices = [];
for (let page = 0; page < 20; page++) {
  const res = await fetch(`https://api.cartesia.ai/voices?${q}`, { headers });
  if (!res.ok) await fail(res);
  const j = await res.json();
  voices.push(...j.data);
  if (!j.has_more || !j.data.length) break;
  q.set("starting_after", j.data[j.data.length - 1].id);
}
const shown = typeof opts.language === "string" ? voices.filter((v) => v.language === opts.language) : voices;
for (const v of shown) console.log(`${v.id}  ${v.language}  ${v.name}${v.is_owner ? "  (yours)" : ""}`);
console.log(`\n${shown.length} voices. Set one: node scripts/voices.mjs --set-default <id>`);
