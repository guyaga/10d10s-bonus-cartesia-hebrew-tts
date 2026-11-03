// Free check: spends no credits. Prints READY, or exactly what is missing.
// Usage: node doctor.mjs            check everything
//        node doctor.mjs --keys     create ~/.cartesia-tts/.env and open it in a text editor
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { CARTESIA_VERSION, ENV_PATH, USER_DIR, applyLexicon, findKey, loadConfig, parseArgs } from "./common.mjs";

const { opts } = parseArgs(process.argv.slice(2));
if (opts.keys) {
  mkdirSync(USER_DIR, { recursive: true });
  if (!existsSync(ENV_PATH)) writeFileSync(ENV_PATH, "CARTESIA_API_KEY=\nGEMINI_API_KEY=\n");
  console.log(`Key file: ${ENV_PATH}\nPaste the keys after the = signs and save. Never paste a key into the chat.`);
  const [cmd, args] = process.platform === "win32" ? ["notepad", [ENV_PATH]] : process.platform === "darwin" ? ["open", ["-t", ENV_PATH]] : ["xdg-open", [ENV_PATH]];
  spawn(cmd, args, { detached: true, stdio: "ignore" }).on("error", () => console.log("Could not open an editor: open the file by hand.")).unref();
  process.exit(0);
}

let ready = true;
const line = (ok, msg, fix) => { console.log(`${ok ? "ok " : "!! "} ${msg}${!ok && fix ? `\n    fix: ${fix}` : ""}`); if (!ok) ready = false; };

const major = Number(process.versions.node.split(".")[0]);
line(major >= 20, `Node ${process.versions.node}`, "install Node 20 or newer");

try { applyLexicon("בדיקה"); line(true, "pronunciation list reads"); }
catch (e) { line(false, "pronunciation list is not valid JSON", "fix ~/.cartesia-tts/lexicon.json"); }

const cartesia = findKey("CARTESIA_API_KEY");
if (!cartesia) line(false, "CARTESIA_API_KEY", "node scripts/doctor.mjs --keys (the key is at play.cartesia.ai, API keys)");
else {
  const r = await fetch("https://api.cartesia.ai/voices?limit=1", { headers: { "X-API-Key": cartesia, "Cartesia-Version": CARTESIA_VERSION } }).catch(() => null);
  line(!!r?.ok, `Cartesia key ${r?.ok ? "works" : `failed (${r ? r.status : "no connection"})`}`, "check the key at play.cartesia.ai");
}

const gemini = findKey("GEMINI_API_KEY");
if (!gemini) line(false, "GEMINI_API_KEY (checks every word)", "node scripts/doctor.mjs --keys (the key is at aistudio.google.com)");
else {
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", { headers: { "x-goog-api-key": gemini } }).catch(() => null);
  line(!!r?.ok, `Gemini key ${r?.ok ? "works" : `failed (${r ? r.status : "no connection"})`}`, "check the key at aistudio.google.com");
}

const cfg = loadConfig();
line(!!cfg.voice, cfg.voice ? `voice: ${cfg.voice_name || cfg.voice}` : "no voice chosen yet", 'clone your own: node scripts/clone.mjs clip.wav --name "My voice" --set-default, or pick one: node scripts/voices.mjs --language he');

console.log(ready ? "\nREADY" : "\nNOT READY: fix the lines marked !!");
process.exit(ready ? 0 : 1);
