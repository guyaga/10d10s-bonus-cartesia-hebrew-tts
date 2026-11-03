// Prepared Hebrew script -> audio, with lint, lexicon, and an optional Gemini check.
// Usage: node speak.mjs <script.txt> <out.wav|out.mp3> [--emotion excited|calm|none] [--speed 1.1] [--voice id] [--check]
// Exit codes: 0 = done (and passed, with --check), 2 = check found errors, 1 = failed.
import { readFileSync, writeFileSync } from "node:fs";
import { applyLexicon, CARTESIA_VERSION, getKey, loadConfig, parseArgs } from "./common.mjs";
import { check, printReport } from "./check.mjs";

const { pos, opts } = parseArgs(process.argv.slice(2));
if (pos.length < 2) { console.error("Usage: node speak.mjs <script.txt> <out.wav|out.mp3> [--emotion e|none] [--speed n] [--voice id] [--check]"); process.exit(1); }
const [scriptPath, out] = pos;
const cfg = loadConfig();
const voice = opts.voice || cfg.voice;
if (!voice) { console.error("No voice chosen yet. Clone your own with scripts/clone.mjs, or pick one with scripts/voices.mjs."); process.exit(1); }

const raw = readFileSync(scriptPath, "utf8").trim();
const { text: transcript, used } = applyLexicon(raw);

// Things the tests showed go wrong, or that Sonic reads aloud as symbols.
const noTags = transcript.replace(/<spell>.*?<\/spell>/g, "");
const lint = [
  [/\d/, "digits: write numbers, times and prices as spoken words"],
  [/ש["״]ח|₪|%/, "symbol: write שקלים / אחוז in words"],
  [/\.{4,}/, "use a single ... for a pause"],
  [/[*#_`]/, "markdown characters get read aloud"],
  [/(?<![\p{L}])[A-Z]{2,}(?![\p{L}])/u, "all-caps Latin is spelled letter by letter; fine only for initials like AI"],
];
for (const [re, msg] of lint) if (re.test(noTags)) console.warn(`lint: ${msg}`);
if (used.length) console.log(`lexicon: ${used.join(", ")}`);

const mp3 = out.toLowerCase().endsWith(".mp3");
const emotion = opts.emotion ?? cfg.emotion;
const res = await fetch("https://api.cartesia.ai/tts/bytes", {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-API-Key": getKey("CARTESIA_API_KEY"), "Cartesia-Version": CARTESIA_VERSION },
  body: JSON.stringify({
    model_id: cfg.model,
    transcript,
    voice,
    output_format: mp3
      ? { container: "mp3", sample_rate: 44100, bit_rate: 192000 }
      : { container: "wav", encoding: "pcm_s16le", sample_rate: 44100 },
    locale: cfg.locale,
    generation_config: {
      speed: Number(opts.speed ?? cfg.speed),
      volume: 1,
      ...(emotion !== "none" && { emotion }),
    },
  }),
});
if (!res.ok) { console.error(`Cartesia ${res.status}: ${await res.text()}`); process.exit(1); }

const audio = Buffer.from(await res.arrayBuffer());
writeFileSync(out, audio);
writeFileSync(`${out}.sent.txt`, transcript); // Exactly what the voice received, so any take can be reproduced.
const secs = mp3 ? null : (audio.length - 44) / (44100 * 2);
console.log(`wrote ${out}${secs ? ` (${secs.toFixed(1)}s)` : ""}`);

if (opts.check) {
  try {
    const r = await check(out, transcript);
    printReport(r);
    writeFileSync(`${out}.check.json`, JSON.stringify(r, null, 2));
    process.exit(r.pass ? 0 : 2);
  } catch (e) { console.error("Could not check:", e.message); process.exit(1); }
}
