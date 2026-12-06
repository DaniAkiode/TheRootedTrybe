# Adding lessons to Trybal

This guide is for anyone writing lessons: you or a native speaker. You don't need to know how to code, only how to edit a text file carefully.

All lesson content and audio must come from you or a native speaker. Do not use AI-generated Yoruba.

## How content is organised

```
content/
  yoruba/
    index.json              List of levels and which lessons are in each
    beginner/
      greetings.json        One file per lesson
    intermediate/
    advanced/

audio/
  yoruba/
    beginner/
      greetings/            One folder per lesson
        good-morning.mp3    One recording per word/phrase
        welcome.mp3
```

Quizzes and flashcards are **built automatically** from each lesson's words and phrases. There are no separate quiz or flashcard files to write.

How the quiz uses your lesson:
- Each word becomes one question (up to 10 per quiz). The wrong answers are other words from the same lesson, so give every word a **different** English meaning and Yoruba text.
- "Listen and choose" questions are only used for words whose audio file exists, so a lesson works with or without recordings.

How flashcards use your lesson: one card per word, with the Yoruba on the front and the English plus the word's `note` on the back.

## Adding a new lesson: step by step

1. **Pick a lesson id.** Lowercase English letters, numbers and hyphens only, e.g. `family`, `numbers-1-10`, `at-the-market`. It must be unique within its level.
2. **Create the lesson file.** Copy `content/yoruba/beginner/greetings.json`, rename the copy to `<lesson-id>.json`, and put it in the right level folder.
3. **Fill it in** (see "Lesson file fields" below).
4. **Add the audio.** Create the folder `audio/yoruba/<level>/<lesson-id>/` and put one `.mp3` per word/phrase in it (see "Audio" below).
5. **List the lesson** in `content/yoruba/index.json`, by adding its id to the `lessons` list of its level. Lessons appear in the app in the order they are listed here.

Example: adding a `family` lesson to Beginner.

```json
{
  "id": "beginner",
  "title": "Beginner",
  "description": "New to Yoruba? Start here.",
  "lessons": ["greetings", "family"]
}
```

## Checking your lesson

Run the site locally (see the main README) and open the lesson in the app. If something is wrong with the file, the app shows a "Something went wrong" screen that says what to fix, for example:

- `... isn't valid JSON` means a quote or comma is missing or extra.
- `"yoruba" is missing` means an item has no Yoruba text.
- `"id" should be "family" to match the file name` means the `id` inside the file and the file name are different.

A lesson that isn't listed in `index.json` won't appear in the app at all.

## Lesson file fields

```json
{
  "id": "greetings",
  "language": "yoruba",
  "level": "beginner",
  "title": "Greetings",
  "description": "One sentence on what this lesson teaches.",
  "items": [
    {
      "id": "good-morning",
      "yoruba": "<Yoruba, with full tone marks>",
      "english": "Good morning",
      "audio": "good-morning.mp3",
      "note": "Optional extra detail about this word."
    }
  ],
  "culture": {
    "title": "Title of the cultural note",
    "body": [
      "First paragraph.",
      "Second paragraph."
    ]
  }
}
```

| Field | Required | What it is |
|-------|----------|------------|
| `id` | Yes | The lesson id. Must match the file name (`greetings` → `greetings.json`). |
| `language` | Yes | Always `yoruba` for now. |
| `level` | Yes | `beginner`, `intermediate` or `advanced`. Must match the folder the file is in. |
| `title` | Yes | Lesson name shown to learners. |
| `description` | Yes | One short sentence shown in the lesson list. |
| `items` | Yes | The words/phrases taught. **At least 4**, so quizzes have enough options to choose from. |
| `items[].id` | Yes | Unique id for the word within this lesson: lowercase English, hyphens, no tone marks (e.g. `good-morning`). |
| `items[].yoruba` | Yes | The word/phrase in Yoruba, **with full tone marks and underdots**. |
| `items[].english` | Yes | The English meaning. Keep it short; it's also used as a quiz answer. |
| `items[].audio` | Yes | The audio file name. Use the item id + `.mp3` (e.g. `good-morning.mp3`). |
| `items[].note` | No | Extra detail for this word (usage, formality, literal meaning). Use `""` if none. |
| `culture.title` | Yes | Heading for the lesson's cultural note. |
| `culture.body` | Yes | The cultural note, one paragraph per line in the list. |

### Rules that keep the app working

- Every text value goes in **double quotes** `"like this"`.
- Put a **comma between items** in a list, but **not after the last one**.
- If the app stops loading a lesson after an edit, paste the file into https://jsonlint.com to find the mistake.
- Save files as **UTF-8** (the default in VS Code), otherwise tone marks will break.

## Tone marks and special letters

Yoruba meaning depends on tone, so every word needs its full marks:

- Underdots: `ẹ`, `ọ`, `ṣ`
- High tone: `á`, `é`, `ẹ́`, `í`, `ó`, `ọ́`, `ú`, `ń`
- Low tone: `à`, `è`, `ẹ̀`, `ì`, `ò`, `ọ̀`, `ù`, `ǹ`
- Mid tone: no mark

Tips for typing them:
- **Windows / Mac:** install a Yoruba keyboard layout, or copy letters from the list above.
- **Phone:** Gboard has a Yoruba keyboard with all tone marks.
- Ask the native speaker reviewing the lesson to check every tone mark before it goes in.

## Audio

- **Format:** `.mp3`
- **Location:** `audio/yoruba/<level>/<lesson-id>/<item-id>.mp3`
  e.g. `audio/yoruba/beginner/greetings/good-morning.mp3`
- **File name:** the item's `id` + `.mp3`, exactly matching the `audio` field in the lesson file. Lowercase, no spaces, no tone marks.
- **One recording per item**, saying just that word or phrase.

Recording tips:
- Record somewhere quiet, about a hand's width from the microphone.
- Speak clearly at a natural pace; don't exaggerate the tones.
- Trim the silence at the start and end.
- Keep each file small: mono, 64-128 kbps is plenty for speech.
- Free tools: Audacity (desktop) or your phone's voice recorder, then convert to `.mp3`.

If a recording isn't ready yet, leave the `audio` field filled in anyway. The app will hide the play button until the file exists.
