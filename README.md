# Cartesia Hebrew TTS: a Claude Code skill

**Hebrew voiceovers in your own cloned voice, with the pronunciation handled: nikud where it matters, numbers as spoken words, and a check of every word after each take.**

![cover](assets/cover.jpg)

> קריינות בעברית בקול שלכם, עם Cartesia Sonic 3.6. רוב הטעויות של קול AI בעברית הן הגייה: בלי ניקוד המודל מנחש תנועות, מין ומספרים. הסקיל מכין את הטקסט, מייצר את הקול, נותן ל-Gemini להקשיב ולמצוא כל מילה שיצאה לא נכון, מתקן רק אותה, וזוכר את התיקון לפעם הבאה.

1. **Prepare**: numbers, times and prices become spoken words, and ambiguous words get nikud
2. **Speak**: Cartesia Sonic 3.6 in your cloned voice or a stock voice, WAV or MP3
3. **Check**: Gemini listens and reports every word that came out wrong
4. **Fix**: only the failed words, at most 3 rounds
5. **Remember**: real fixes go into your personal pronunciation list

## At a glance

- **What it makes:** Hebrew voiceover files (WAV or MP3) from your script, in your own cloned voice or a stock voice, with every word checked for pronunciation.
- **Good for:** narration for reels and explainers in your own voice; Hebrew lines full of numbers, times and prices; fixing one mispronounced word without redoing the whole take; making an instant voice clone from a short clip.
- **Models and tools:** Cartesia Sonic 3.6 for the voice and instant cloning, Gemini 3.7 Flash to listen and check every word (Gemini 3.1 Pro as a fallback).
- **What you need:** Node 20+ and git (no other packages), a Cartesia account and `CARTESIA_API_KEY` (from play.cartesia.ai, the free plan works), and `GEMINI_API_KEY`. No CLI to install; `node scripts/doctor.mjs --keys` opens the key file for you. It does not run without both keys.
- **Cost:** 1 Cartesia credit per character, about 750-800 credits per minute of audio. The free plan includes 20,000 credits a month (personal use); commercial use needs a paid plan from $5 a month. The check uses your Gemini key.
- **Time:** about a minute for a short line, including the check (estimated); a 30-60 second clip for a clone.
- **Works with:** ai-voice-audio (ElevenLabs), gemini-tts, explainer-video, twin-studio, ultimate-subs-maker.
- **Voice check:** before a take is handed on, the voice is heard back and compared with the script (the shared Sparta voice check): a table of written / heard / fix, retakes of only the failing lines, and fixes saved to your pronunciation list for next time. Uses your ElevenLabs key (Scribe) or your Gemini key, under $0.01 a film.
- **Install:** Members: copy the install prompt from the skill's page at guyaga.club. Or by hand: `git clone https://github.com/guyaga/10d10s-bonus-cartesia-hebrew-tts ~/.claude/skills/cartesia-hebrew-tts`

## Install

Paste into Claude Code:

```
Install the Cartesia Hebrew TTS skill: clone https://github.com/guyaga/10d10s-bonus-cartesia-hebrew-tts into ~/.claude/skills/cartesia-hebrew-tts (git pull there if it already exists). Install git or Node 20+ yourself if they are missing on this computer. Then follow the skill's "First run" section step by step: talk to me in Hebrew, in plain words, and wait for me after each step. Never ask me to paste an API key into this chat: run node scripts/doctor.mjs --keys so I can paste them into the key file. When doctor says READY, make one short test line and tell me where to listen to it.
```

Then just ask: *"Make a voiceover from this script"*.

## What you need

| | Needed | Notes |
|---|---|---|
| A Cartesia account and `CARTESIA_API_KEY` | Required | play.cartesia.ai. The free plan works. |
| `GEMINI_API_KEY` | Required | Checks every word. The same key as the Nano Banana image skill. |
| A voice | Required | Clone your own from a 30 to 60 second clip, or pick a stock voice. |
| Node 20+, git | Installed for you | No other packages. |

Keys go in `~/.cartesia-tts/.env` (`doctor.mjs --keys` opens it in a text editor) or in environment variables.

## What it costs

1 Cartesia credit per character, about 750 to 800 credits per minute of audio. The free plan includes 20,000 credits a month and instant voice cloning, for evaluation and personal use. Commercial use needs a paid plan, from $5 a month. Current details are on [Cartesia's pricing page](https://www.cartesia.ai/pricing). The check runs on your Gemini key.

## Privacy

Clone only your own voice, or a voice whose owner gave clear permission.

## The scripts

| Script | What it does |
|---|---|
| `scripts/doctor.mjs` | free check of the keys and voice, ends with READY or what to fix; `--keys` opens the key file |
| `scripts/voices.mjs` | lists voices (`--mine`, `--language he`), `--set-default <id>` |
| `scripts/clone.mjs` | an instant voice clone from one clip |
| `scripts/speak.mjs` | script to audio, with `--check` |
| `scripts/check.mjs` | checks any existing take against its script |

---

Made by Guy Aga for **Sparta by Guyaga**, the Hebrew-first AI club at https://guyaga.club. Members get the step-by-step video for this skill, the courses, hourly AI news and the community.
