// Instant voice clone from one clip. Prints the new voice ID.
// Usage: node clone.mjs <clip> --name "Voice name" [--language he] [--set-default]
import { readFileSync, statSync } from "node:fs";
import { basename, extname } from "node:path";
import { CARTESIA_VERSION, getKey, loadConfig, parseArgs, saveConfig } from "./common.mjs";

const { pos, opts } = parseArgs(process.argv.slice(2));
if (!pos[0] || !opts.name) { console.error('Usage: node clone.mjs <clip> --name "Voice name" [--language he] [--set-default]'); process.exit(1); }

const OK = [".flac", ".mp3", ".mpeg", ".mpga", ".oga", ".ogg", ".wav", ".webm"];
if (!OK.includes(extname(pos[0]).toLowerCase())) { console.error(`Unsupported format. Use one of: ${OK.join(" ")}`); process.exit(1); }
if (statSync(pos[0]).size > 16 * 1024 * 1024) { console.error("Clip is over Cartesia's 16 MB limit. Trim it to 60 seconds or less."); process.exit(1); }

const form = new FormData();
form.append("clip", new Blob([readFileSync(pos[0])]), basename(pos[0]));
form.append("name", opts.name);
form.append("language", opts.language || "he");
form.append("access", "private");

const res = await fetch("https://api.cartesia.ai/voices/clone", {
  method: "POST",
  headers: { "X-API-Key": getKey("CARTESIA_API_KEY"), "Cartesia-Version": CARTESIA_VERSION },
  body: form,
});
if (!res.ok) { console.error(`Cartesia ${res.status}: ${await res.text()}`); process.exit(1); }
const v = await res.json();
console.log(`voice id: ${v.id}  name: ${v.name}  language: ${v.language}`);
if (opts["set-default"]) {
  const cfg = loadConfig();
  saveConfig({ ...cfg, voice: v.id, voice_name: v.name });
  console.log("Set as the default voice.");
}
