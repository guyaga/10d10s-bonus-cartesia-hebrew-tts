// Prepared Hebrew script -> audio, with lint, both pronunciation lists, and the shared voice check.
// Usage: node speak.mjs <script.txt> <out.wav|out.mp3> [--emotion excited|calm|none] [--speed 1.1] [--voice id] [--check] [--vowels]
//   --check   the shared voice check (scripts/voicecheck): listens back, shows written / heard / fix, retakes only a failing
//             take (2 rounds at most) and saves the spelling that fixed it to ~/.voice-check/pronunciation.json
//   --vowels  also the Gemini vowel and stress review (scripts/check.mjs), a second opinion for words with two readings
// Exit codes: 0 = done (and passed, with --check), 2 = check found errors, 1 = failed.
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { applyLexicon, CARTESIA_VERSION, findKey, getKey, loadConfig, parseArgs } from "./common.mjs";
import { check, printReport } from "./check.mjs";

const VC = join(dirname(fileURLToPath(import.meta.url)), "voicecheck", "vc.mjs");
// the voice check finds the keys in the environment; hand it the ones kept in ~/.cartesia-tts/.env
const vcEnv = { ...process.env };
for (const k of ["GEMINI_API_KEY", "ELEVENLABS_API_KEY", "ELEVEN_API_KEY"]) { const v = findKey(k); if (v) vcEnv[k] = v; }

const { pos, opts } = parseArgs(process.argv.slice(2));
if (pos.length < 2) { console.error("Usage: node speak.mjs <script.txt> <out.wav|out.mp3> [--emotion e|none] [--speed n] [--voice id] [--check]"); process.exit(1); }
const [scriptPath, out] = pos;
const cfg = loadConfig();
const voice = opts.voice || cfg.voice;
if (!voice) { console.error("No voice chosen yet. Clone your own with scripts/clone.mjs, or pick one with scripts/voices.mjs."); process.exit(1); }

const raw = readFileSync(scriptPath, "utf8").trim();
// the shared pronunciation list first (fixes learned in any skill), then this skill's own lexicon
const shared = spawnSync(process.execPath, [VC, "apply", "--text", raw], { encoding: "utf8", env: vcEnv });
const { text: transcript, used } = applyLexicon(shared.status === 0 && shared.stdout.trim() ? shared.stdout.trim() : raw);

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
  // retakes go through this same script (without --check), with the same voice and settings
  const again = [process.execPath, join(dirname(fileURLToPath(import.meta.url)), "speak.mjs"), "{text}", "{out}", "--voice", voice,
    ...(opts.emotion ? ["--emotion", String(opts.emotion)] : []), ...(opts.speed ? ["--speed", String(opts.speed)] : [])].map((x) => (/[\s"]/.test(x) || x === process.execPath ? `"${x}"` : x)).join(" ");
  const r = spawnSync(process.execPath, [VC, "check", "--script", scriptPath, "--audio", out, "--regen", "--regen-cmd", again], { stdio: "inherit", env: vcEnv });
  let code = r.status ?? 1;
  if (opts.vowels) {
    try {
      const v = await check(out, transcript);
      printReport(v);
      writeFileSync(`${out}.check.json`, JSON.stringify(v, null, 2));
      if (!v.pass && code === 0) code = 2;
    } catch (e) { console.error("Could not run the vowel review:", e.message); }
  }
  process.exit(code);
}
