# Trybal - Build Plan

This plan breaks the MVP from `project-brief.md` into small stages you can do one at a time, in order. Each stage ends with something you can open in a browser and check.

**How to use this file:** pick the next unchecked stage and finish its "Done when" checks before moving on. Tick off tasks as you go.

---

## Content track (runs alongside the build)

You or a native speaker produce the lessons and audio. This is usually the slowest part, so start it early and keep it going alongside the code stages.

- [ ] Write the list of Beginner lesson topics (e.g. greetings, family, numbers, food)
- [ ] Write the first 2-3 Beginner lessons in full (words, translations, tone marks, cultural notes)
- [ ] Record audio for those lessons
- [ ] Carry on with the remaining Beginner lessons, then Intermediate, then Advanced

The code stages only need **one** real lesson to start. Everything else can be filled in later.

---

## Stage 1 - Project setup

**Goal:** an empty site that runs locally.

- [x] Create the folder structure (`index.html`, `css/`, `js/`, `content/yoruba/`, `audio/yoruba/`)
- [x] Add a basic `index.html` with the Trybal name
- [x] Add a `README.md` explaining how to run the site locally
- [x] Make the first git commit and push it to GitHub
- [x] Link the folder to a Vercel project (`trybal`) and run it locally with `vercel dev`

**Done when:** `vercel dev` shows a "Trybal" page in the browser.

> Deployment is left until Stage 11. The Vercel project exists but is not connected to the GitHub repo yet, so pushes do not deploy.

---

## Stage 2 - Content format

**Goal:** decide how a lesson is stored, before writing any code that reads it.

- [x] Design the JSON shape of a lesson: title, level, words/phrases, English translation, audio file name, cultural note
- [x] Design the JSON shape of quiz questions and flashcards (decided: both are built automatically from the lesson's words)
- [x] Decide on audio file format and naming (`.mp3`, `audio/yoruba/<level>/<lesson-id>/<item-id>.mp3`)
- [ ] Write **one** real Beginner lesson in this format, with correct tone marks (template ready: fill in the `TODO`s in `content/yoruba/beginner/greetings.json`)
- [ ] Record the audio for that one lesson (into `audio/yoruba/beginner/greetings/`)
- [x] Write a short `content/README.md` so you (or a native speaker) know how to add new lessons

**Done when:** one complete lesson exists as a JSON file, with its audio files, and the format is written down.

---

## Stage 3 - Page structure and navigation

**Goal:** you can click through the app's screens, even with placeholder content.

- [x] Home screen: what Trybal is, plus a "Start learning" button
- [x] Level select screen: Beginner / Intermediate / Advanced
- [x] Lesson list screen for a level
- [x] Empty lesson screen
- [x] Navigation between screens works, including going back

**Done when:** you can go Home → pick a level → see a lesson list → open a lesson → go back.

---

## Stage 4 - Lesson viewer

**Goal:** a real lesson loads from JSON and shows on screen.

- [x] Load the lesson JSON file with `fetch`
- [x] Display each word/phrase with its English translation
- [x] Display the cultural note
- [x] Check that Yoruba tone marks and underdots (e.g. ẹ, ọ, ṣ, à, é) display correctly in the chosen font (checked on Windows/Edge; recheck on phones with `dev/font-check.html`)
- [x] Load the lesson list from the content files instead of hard-coding it

**Done when:** the lesson from Stage 2 shows correctly with all tone marks, and adding a second lesson file makes it appear in the list without code changes.

---

## Stage 5 - Audio pronunciation

**Goal:** learners can hear every word.

- [x] Add a play button next to each word/phrase
- [x] Play the matching audio file when clicked
- [x] Handle a missing audio file gracefully (no crash; button hidden or disabled)

**Done when:** every word in the sample lesson plays the right recording, on desktop and on a phone.

---

## Stage 6 - Quizzes

**Goal:** a short quiz at the end of each lesson checks understanding.

- [x] Quiz screen reached from the end of a lesson
- [x] Multiple-choice questions (e.g. "What does *Ẹ káàárọ̀* mean?" and the reverse, English → Yoruba)
- [x] Optional: "Listen and choose" questions using the audio (only for words whose recording exists)
- [x] Show right/wrong feedback after each answer
- [x] Show a score at the end, with options to retry or continue

> Tip: use multiple choice rather than typed answers for now. Typing Yoruba tone marks on a normal keyboard is hard, and comparing typed answers is fiddly.

**Done when:** you can finish a lesson, take its quiz, and see your score.

---

## Stage 7 - Flashcards

**Goal:** learners can review vocabulary from lessons they've done.

- [x] Flashcard screen: Yoruba on the front, English (and the word's note) on the back
- [x] Tap/click to flip, with a play-audio button on the card
- [x] Next/previous card controls (plus left/right arrow keys)
- [x] Optional: shuffle, and "I knew this / I didn't" buttons ("Got it" / "Still learning", with a review of the cards still being learned)

**Done when:** you can review all the words from a lesson as flashcards, with audio.

---

## Stage 8 - Saving progress

**Goal:** the app remembers where a learner got to, without accounts.

- [x] Save completed lessons and quiz scores in `localStorage` (a lesson is completed when its quiz is finished, at any score; the best score is kept)
- [x] Show completed lessons with a tick in the lesson list
- [x] Remember the chosen level, so returning users skip the level select screen
- [x] Let users change level at any time (so intermediate/advanced learners can skip ahead or go back)
- [x] Add a "Reset progress" option

**Done when:** you finish a lesson, close the browser, reopen the site, and your progress is still there.

---

## Stage 9 - Design and mobile polish

**Goal:** the app looks like Trybal and works well on a phone.

- [ ] Pick colours, fonts and a simple visual style
- [ ] Make every screen work on a phone screen first, then desktop
- [ ] Make buttons large enough to tap easily
- [ ] Basic accessibility: readable text sizes, good contrast, works with the keyboard, alt text on images

**Done when:** you'd be happy showing it to someone on your phone.

---

## Stage 10 - Testing with real learners

**Goal:** find out what's confusing before launch.

- [ ] Have enough Beginner content ready for a real session (from the content track)
- [ ] Ask 3-5 people in the diaspora to try it while you watch or ask for feedback
- [ ] Ask a native speaker to check the content and audio once more
- [ ] Write down problems and fix the important ones

**Done when:** testers can get through lessons, quizzes and flashcards without help, and the native speaker is happy with the accuracy.

---

## Stage 11 - Launch the MVP

**Goal:** Trybal (Yoruba) is publicly available.

- [ ] Connect the GitHub repo to the `trybal` Vercel project and deploy
- [ ] Check that pushing to `main` updates the live site automatically
- [ ] Final check that all lessons, audio and quizzes work on the live site
- [ ] Add a page title, description and favicon
- [ ] Optional: connect a custom domain on Vercel
- [ ] Share it with your first learners

**Done when:** people outside your test group are using it.

---

## After the MVP (not part of v1)

These come later, in roughly this order. Each will get its own staged plan when you reach it.

1. **Igbo and Swahili:** add them as new content folders. If Stage 2 was done well, this should need little or no code.
2. **v2 - User accounts:** login and progress synced across devices.
3. **AI chatbot:** practise conversation in your chosen language.
