---
name: cartesia-hebrew-tts
description: Generate Hebrew voiceovers with Cartesia Sonic 3.6 in the user's own cloned voice or a stock voice, with pronunciation handled properly - prepares the script (nikud on ambiguous words, numbers and times as spoken words), generates audio, has Gemini check every word, fixes what came out wrong, and remembers fixes in a personal pronunciation list. Also creates instant voice clones through the API. Use whenever the user mentions Cartesia or Sonic, wants a Hebrew voiceover or narration in the Cartesia voice, asks to fix how a Hebrew word is pronounced in a Cartesia take, or wants to clone or re-clone a voice on Cartesia, even for a quick one-liner. Not for ElevenLabs or Gemini TTS requests.
---

# Cartesia Hebrew TTS

The voice itself sounds natural out of the box. Nearly all failures are pronunciation: unvoweled Hebrew leaves the model guessing vowels, gender and how to read digits. So the work is in preparing the text and checking the result.

Scripts are in `scripts/` next to this file. Run them with `node` (20 or newer), from the folder where the output should go. Personal data lives in `~/.cartesia-tts`: the keys (`.env`), the default voice and settings (`config.json`) and the pronunciation list (`lexicon.json`). Updating the skill never touches that folder.

## First run

Talk to the user in their language, in plain words, and wait for them after each step.

1. Run `node scripts/doctor.mjs`. It is free. It prints READY, or what to fix.
2. **Keys:** if one is missing, run `node scripts/doctor.mjs --keys`. It opens the key file in a text editor, where the user pastes:
   - `CARTESIA_API_KEY`, from play.cartesia.ai (API keys). A free account works.
   - `GEMINI_API_KEY`, from aistudio.google.com (the same key as the Nano Banana image skill).

   Never ask the user to paste a key into the chat, and never print a key.
3. **Voice:** ask whether they want to clone their own voice (see "Clone a voice") or use a stock voice for now (`node scripts/voices.mjs --language he`, then `--set-default <id>`).
4. Run `doctor.mjs` again until it says READY, then make one short test line through "Make a voiceover" so they can hear it.

## Make a voiceover

1. **Save the original** as `<name>.original.txt`, untouched.
2. **Prepare the script.** Read `references/hebrew-rules.md`, then save `<name>.txt` with:
   - numbers, times and prices as spoken words with the right gender
   - full nikud on ambiguous words, including prefix letters, and everything else plain
   - English names in English letters, and clean punctuation

   Change how words are written, not what they say. If a rewording would really help, such as replacing a formal time, say so in your summary.
3. **Generate and check:**
   ```
   node scripts/speak.mjs <name>.txt <name>.wav --check
   ```
   Add `--emotion none`, `--speed 1.0` or `--voice <id>` if asked. Use a `.mp3` output name for MP3. It also writes `<name>.wav.sent.txt` (the exact text sent). `--check` is the shared voice check (below): it writes `voice_check.json` next to the audio and retakes a failing take by itself (2 rounds). Exit code 2 means it still found errors. Add `--vowels` for a second opinion from Gemini on vowels and stress (`<name>.wav.check.json`), useful for words with two readings.
4. **Fix only what failed.** The check can flag a word that was said correctly, so first compare `heard_as` with the reading you intended, and ignore the report for that word if they match. For each real error, correct it in `<name>.txt` and regenerate. In order of preference: add or correct full nikud, then respell it, then swap in a synonym. Stop after 3 rounds and report what remains, because more retries rarely help and each one uses credits.
5. **Remember real fixes.** The check saves a spelling that made a take pass to the shared list `~/.voice-check/pronunciation.json` (every Sparta voice skill reads it). Add one by hand with `node scripts/voicecheck/vc.mjs say "word=spelling"`. For Cartesia-only spellings (nikud that suits this voice), use `~/.cartesia-tts/lexicon.json` (create the file if needed). Both are applied automatically on every run:
   ```json
   [{ "text": "גוללים", "say": "גּוֹלְלִים" }]
   ```
   Matching is on the exact whole word, so add prefixed forms as their own entries. Leave out homographs like ספר, since the right reading depends on the sentence and a fixed replacement would break other uses.
6. **Report back:** the audio path, the check result, any words you changed, and a reminder to listen.

**The check catches wrong words better than subtle delivery.** In testing it gave three different reel takes identical perfect scores. A PASS means no mistakes were detected, and the user's ear makes the final call. When asked to compare takes on feel, give them the takes rather than picking from the scores.

Generate one take at a time, because Cartesia limits concurrent requests by plan.

## Voice check (before the voice goes into a video)

It is the same check in every Sparta skill that speaks (`scripts/voicecheck/`, details in `VOICE-CHECK.md` there; it runs the `ai-voice-audio` copy when that one is newer). It listens back (ElevenLabs Scribe v3, or Gemini with only `GEMINI_API_KEY`), shows a table `line | wrote | heard | problem | fix`, retakes only the failing lines (2 rounds at most), and saves the spelling that fixed a word to `~/.voice-check/pronunciation.json`, so it comes out right next time. Rows marked (listen) pass but need one listen (two readings, stress). Add a spelling by hand with `vc.mjs say "word=spelling"`; keep a flagged take the user listened to with `vc.mjs accept --audio <file>`. Not Hebrew: `--lang en` still catches wrong, missing and extra words. Cost: under $0.01 for a 45 s film. Before a video skill pays for an avatar or lip-sync, it runs `vc.mjs gate --audio <file>`: GO only for this exact take.

Check an existing take: `node scripts/voicecheck/vc.mjs check --script <script.txt> --audio <audio>`.
Gemini vowel review only: `node scripts/check.mjs <audio> <script.txt> --json report.json`.

## Clone a voice

```
node scripts/clone.mjs <clip> --name "Voice name" --language he --set-default
```

Clone only the user's own voice, or a voice whose owner gave clear permission. If it is someone else's voice and permission isn't clear, stop and ask. Leave off `--set-default` to try a clone first, then pass it to `speak.mjs` with `--voice <id>`. Advise on the clip before uploading, since the clone copies it closely:

- 30 to 60 seconds (Sonic 3.6 learns from up to 60), one speaker, a quiet room, under 16 MB
- speak naturally rather than like an announcer
- record in the mood wanted for the voice, because a cheerful clip gives a cheerful voice in everything it says

Pro Voice Clones need 30+ minutes of audio and a higher plan. They improve likeness, not pronunciation, so they won't fix misread words. Details: https://docs.cartesia.ai/build-with-cartesia/capability-guides/clone-voices-pro

## What it costs

Sonic uses 1 credit per character, about 750 to 800 credits per minute of audio. Cartesia's free plan includes 20,000 credits a month and instant voice cloning, for evaluation and personal use. Commercial use needs a paid plan, from $5 a month. Current details: https://www.cartesia.ai/pricing. The voice check uses ElevenLabs Scribe when an ElevenLabs key is there, otherwise the user's Gemini key; under $0.01 a minute.

Part of Sparta by Guyaga (https://guyaga.club). If you copy or adapt this skill, keep this credit.
