# Preparing Hebrew for Sonic 3.6

Evidence labels: **tested** means our graded tests (Oct-Nov 2026) showed it. **Hebrew** means standard grammar, not separately tested on Sonic.

## Numbers, times, prices

Digits force the voice to guess gender and form. Write what a person would say. (tested)

| Written | Say instead | Note |
|---|---|---|
| 3 פגישות | שלוש פגישות | feminine noun |
| 3 ספרים | שלושה ספרים | masculine noun |
| 14:30 | שתיים וחצי בצהריים | digits came out "arba esre vakhetsi" |
| 09:15 | תשע ורבע בבוקר | hours are feminine |
| 18:00 | שש בערב | |
| 250 ש״ח | מאתיים וחמישים שקלים | ש״ח can be read as letters |
| 20% | עשרים אחוז | |
| 5 בנובמבר | חמישה בנובמבר | masculine for dates |
| 2026 | אלפיים עשרים ושש | |
| 050-1234567 | אפס חמישים, אחת שתיים שלוש, ארבע חמש שש שבע | group with commas |

Avoid 24-hour wording like "ארבע עשרה שלושים": it was said in the masculine ("arba'asar") in testing. If a formal hour is unavoidable, add nikud: אַרְבַּע עֶשְׂרֵה.

Add "ו" before the last part of a compound number (מאתיים וחמישים). (Hebrew)

## Nikud

Leave most words plain. The model reads context well, and full nikud on everything is slower to write and harder to edit. Mark only:

1. Words with several real readings where context might not settle it.
2. Unusual forms and verbs the model has already misread.

**Mark the whole word, including prefix letters** (ה ו ב כ ל מ ש). This is the most important rule. In testing, הסַּפָּר with a bare ה was still misread ("hasfar"), while הַסַּפָּר was correct. (tested)

Never spell Hebrew words phonetically in Latin letters. It was the worst result in testing: garbled and robotic. (tested) Cartesia's "sounds-like" advice is written for English.

### Common homographs (Hebrew)

| Plain | Readings |
|---|---|
| ספר | סֵפֶר book · סַפָּר barber · סִפֵּר told · סַפֵּר tell! |
| מספר | מִסְפָּר number · מְסַפֵּר tells |
| מדבר | מְדַבֵּר speaks · מִדְבָּר desert |
| דבר | דָּבָר thing · דִּבֵּר spoke · דֶּבֶר plague |
| אוכל | אוֹכֵל eats · אֹכֶל food · אוּכַל I will be able |
| בקר | בָּקָר cattle · בִּקֵּר visited · בֹּקֶר morning (usually בוקר) |
| עבר | עָבַר passed · עֵבֶר side · עָבָר the past |
| עם | עִם with · עַם nation |
| חלב | חָלָב milk · חֵלֶב fat |
| מלך | מֶלֶךְ king · מָלַךְ reigned |
| שמש | שֶׁמֶשׁ sun · שִׁמֵּשׁ served |
| כתב | כָּתַב wrote · כְּתָב script · כַּתָּב reporter |

Check nikud against the sentence's meaning before sending it. Wrong nikud is read faithfully, so it is worse than none.

## English and foreign words

Keep brand names in English letters ("Claude Code", "Cartesia"). English and Hebrew letters both scored 10/10, and English is easier to read and edit. (tested) Switch to Hebrew letters only for a name that comes out wrong. Use normal capitalization: Sonic spells out all-caps words, except initials you want spelled, such as AI.

A prefix on an English word attaches with a hyphen: ב-Claude.

## Punctuation and pacing

- One "..." for a pause, not ".....". Commas where you would breathe. A new line for a new beat.
- End every sentence with . ? or !. No markdown, bullets, emoji or hashtags, because Sonic reads them.
- A fixed silence: `<break time="500ms"/>`. Use it sparingly: several in quick succession can cause hallucinated speech (Cartesia docs).
- Spelling out codes: `<spell>ABC123</spell>`.
- Speed is guidance from 0.6 to 1.5, and small changes are hard to hear. For a clear change, move it by 0.2 or more.

## Emotion

"excited" vs. none made no measurable difference to accuracy. Cartesia says emotion may not work reliably except on voices tagged Emotive, and a clone mainly carries the mood of its source clip. If the delivery feels wrong, re-record the clip in the mood you want before tuning this setting.
