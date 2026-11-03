// Shared helpers: API keys, config, the personal lexicon, and tiny argv parsing.
// Everything personal lives in ~/.cartesia-tts (voice, pronunciation list, keys), outside the
// skill folder, so `git pull` never touches it and the skill folder never holds a secret.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const USER_DIR = process.env.CARTESIA_TTS_HOME || join(homedir(), ".cartesia-tts");
export const ENV_PATH = join(USER_DIR, ".env");
export const CONFIG_PATH = join(USER_DIR, "config.json");
export const LEXICON_PATH = join(USER_DIR, "lexicon.json");
const DEFAULTS_PATH = join(here, "..", "data", "config.default.json");
export const CARTESIA_VERSION = "2026-08-14";

function readEnvFile(path, name) {
  if (!existsSync(path)) return null;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const i = line.indexOf("=");
    if (i > 0 && line.slice(0, i).trim() === name) return line.slice(i + 1).trim() || null;
  }
  return null;
}

/** The key, or null. Order: environment, a .env in the current folder, ~/.cartesia-tts/.env. */
export const findKey = (name) => process.env[name] || readEnvFile(join(process.cwd(), ".env"), name) || readEnvFile(ENV_PATH, name);

export function getKey(name) {
  const k = findKey(name);
  if (k) return k;
  console.error(`Missing ${name}. Run: node scripts/doctor.mjs --keys, paste the key into the file that opens, and save it.`);
  process.exit(3);
}

export function loadConfig() {
  const base = JSON.parse(readFileSync(DEFAULTS_PATH, "utf8"));
  return existsSync(CONFIG_PATH) ? { ...base, ...JSON.parse(readFileSync(CONFIG_PATH, "utf8")) } : base;
}
export function saveConfig(c) {
  mkdirSync(USER_DIR, { recursive: true });
  writeFileSync(CONFIG_PATH, JSON.stringify(c, null, 2) + "\n");
}

// Replace whole words only. Prefixed forms are separate entries on purpose: a bare
// prefix on a voweled word is what caused the misreading in the original tests.
export function applyLexicon(text) {
  const entries = existsSync(LEXICON_PATH) ? JSON.parse(readFileSync(LEXICON_PATH, "utf8")) : [];
  const used = [];
  for (const { text: from, say } of entries) {
    const esc = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(?<![\\p{L}\\p{M}])${esc}(?![\\p{L}\\p{M}])`, "gu");
    if (re.test(text)) { text = text.replace(re, say); used.push(from); }
  }
  return { text, used };
}

export function parseArgs(argv) {
  const pos = [], opts = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith("--")) { pos.push(argv[i]); continue; }
    const k = argv[i].slice(2);
    if (argv[i + 1] === undefined || argv[i + 1].startsWith("--")) opts[k] = true;
    else opts[k] = argv[++i];
  }
  return { pos, opts };
}
