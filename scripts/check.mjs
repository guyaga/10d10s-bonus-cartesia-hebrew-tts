// Gemini listens to a take and reports every word said differently from the script.
// Usage: node check.mjs <audio> <script.txt> [--json report.json]
// Exit codes: 0 = pass, 2 = errors found, 1 = could not check.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { getKey, parseArgs } from "./common.mjs";

const MODELS = [process.env.GEMINI_MODEL || "gemini-3.7-flash", "gemini-3.1-pro-preview"];
const MIN_ACCURACY = 9;

const schema = {
  type: "object",
  properties: {
    heard_transcript: { type: "string" },
    errors: {
      type: "array",
      items: {
        type: "object",
        properties: {
          intended: { type: "string" },
          heard_as: { type: "string", description: "What was actually said, in Latin transliteration" },
          kind: { type: "string", enum: ["wrong vowels", "wrong word", "skipped", "added", "wrong stress", "number/gender", "english name", "other"] },
        },
        required: ["intended", "heard_as", "kind"],
      },
    },
    accuracy: { type: "integer" },
    naturalness: { type: "integer" },
    energy: { type: "string" },
    pacing_notes: { type: "string" },
  },
  required: ["heard_transcript", "errors", "accuracy", "naturalness", "energy", "pacing_notes"],
};

const prompt = (script) => `You are a strict native Israeli Hebrew speech coach auditing a text-to-speech take.

SCRIPT THE VOICE WAS GIVEN (nikud marks the exact vowels wanted; words without nikud should get their natural reading in context):
${script}

Listen to the audio and:
1. Write exactly what you hear in Hebrew (heard_transcript), with nikud on any word whose pronunciation is ambiguous. Do not correct the speaker.
2. List every word said differently from the script: wrong vowels, wrong word, skipped or added words, wrong stress, wrong number gender, mangled English names. Give the script word and how it was actually said in Latin transliteration. Empty list if perfect.
3. Score accuracy and naturalness from 1 to 10. Describe the energy and any pacing problems.
Normal Israeli colloquial pronunciation is not an error. Do not invent errors you did not hear.`;

export async function check(audioPath, script) {
  const data = readFileSync(audioPath).toString("base64");
  const mime = audioPath.toLowerCase().endsWith(".mp3") ? "audio/mpeg" : "audio/wav";
  const body = JSON.stringify({
    contents: [{ parts: [{ inline_data: { mime_type: mime, data } }, { text: prompt(script) }] }],
    generationConfig: { responseMimeType: "application/json", responseSchema: schema, temperature: 0 },
  });
  let lastErr;
  for (const model of MODELS) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": getKey("GEMINI_API_KEY") },
        body,
      });
      if (res.ok) {
        const j = await res.json();
        const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("");
        if (text) {
          const report = JSON.parse(text);
          return { model, pass: report.errors.length === 0 && report.accuracy >= MIN_ACCURACY, ...report };
        }
        lastErr = `empty response from ${model}`;
      } else {
        lastErr = `${model}: ${res.status} ${(await res.text()).slice(0, 200)}`;
        if (res.status !== 429 && res.status < 500) break; // Not transient: try the next model.
      }
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
    }
  }
  throw new Error(lastErr);
}

export function printReport(r) {
  console.log(`${r.pass ? "PASS" : "FAIL"}  accuracy ${r.accuracy}/10, natural ${r.naturalness}/10  (${r.model})`);
  console.log(`energy: ${r.energy}`);
  if (r.pacing_notes) console.log(`pacing: ${r.pacing_notes}`);
  for (const e of r.errors) console.log(`  - ${e.kind}: ${e.intended} -> "${e.heard_as}"`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pos, opts } = parseArgs(process.argv.slice(2));
  if (pos.length < 2) { console.error("Usage: node check.mjs <audio> <script.txt> [--json report.json]"); process.exit(1); }
  try {
    const r = await check(pos[0], readFileSync(pos[1], "utf8"));
    printReport(r);
    if (opts.json) writeFileSync(opts.json, JSON.stringify(r, null, 2));
    process.exit(r.pass ? 0 : 2);
  } catch (e) { console.error("Could not check:", e.message); process.exit(1); }
}
