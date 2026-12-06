// Trybal - main app script
//
// The app is a single page. Each "screen" is drawn into <main id="app">
// based on the part of the address after the # (the "hash"):
//
//   #/                             Home
//   #/levels                       Level select
//   #/levels/beginner              Lesson list for a level
//   #/lessons/beginner/greetings   A single lesson
//   #/lessons/beginner/greetings/quiz         The quiz for a lesson
//   #/lessons/beginner/greetings/flashcards   Flashcards for a lesson
//
// Using the hash means the browser's back/forward buttons work, and the
// site needs no special server setup.
//
// Levels and lessons are loaded from the content/ folder, so adding a lesson
// only needs a new JSON file and an entry in content/yoruba/index.json
// (see content/README.md). No code changes.

const LANGUAGE = "yoruba";
const CONTENT_ROOT = `content/${LANGUAGE}`;

const app = document.getElementById("app");

// ---------- Helpers ----------

// Makes text safe to put inside HTML (so content can't break the page).
// Also normalises Unicode (NFC) so tone marks typed in different ways
// display the same.
function escapeHtml(text) {
  return String(text)
    .normalize("NFC")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function backLink(href, label) {
  return `<a class="back-link" href="${href}">&larr; ${escapeHtml(label)}</a>`;
}

// An error that is safe and useful to show on screen.
class ContentError extends Error {}

// ---------- Loading content ----------

// Files are only downloaded once per visit; later requests reuse the result.
const cache = new Map();

function loadJson(path) {
  if (!cache.has(path)) {
    const request = fetch(path)
      .then((response) => {
        if (!response.ok) {
          throw new ContentError(`Couldn't find ${path} (error ${response.status}).`);
        }
        return response.text();
      })
      .then((text) => {
        try {
          return JSON.parse(text);
        } catch (error) {
          throw new ContentError(`${path} isn't valid JSON: ${error.message}`);
        }
      })
      .catch((error) => {
        cache.delete(path); // allow a retry
        if (error instanceof ContentError) throw error;
        throw new ContentError(`Couldn't load ${path}. Check your connection and try again.`);
      });
    cache.set(path, request);
  }
  return cache.get(path);
}

async function loadIndex() {
  const index = await loadJson(`${CONTENT_ROOT}/index.json`);
  if (!Array.isArray(index.levels)) {
    throw new ContentError(`${CONTENT_ROOT}/index.json is missing its "levels" list.`);
  }
  return index;
}

async function loadLevel(levelId) {
  const index = await loadIndex();
  return index.levels.find((level) => level.id === levelId) || null;
}

async function loadLesson(levelId, lessonId) {
  const path = `${CONTENT_ROOT}/${levelId}/${lessonId}.json`;
  const lesson = await loadJson(path);
  const problems = checkLesson(lesson, levelId, lessonId);
  if (problems.length > 0) {
    throw new ContentError(`${path} has problems:\n- ${problems.join("\n- ")}`);
  }
  return lesson;
}

// Checks a lesson file has everything the app needs.
// Returns a list of problems in plain English (empty if all good).
function checkLesson(lesson, levelId, lessonId) {
  const problems = [];
  const isText = (value) => typeof value === "string" && value.trim() !== "";

  if (lesson.id !== lessonId) problems.push(`"id" should be "${lessonId}" to match the file name.`);
  if (lesson.level !== levelId) problems.push(`"level" should be "${levelId}" to match its folder.`);
  if (!isText(lesson.title)) problems.push(`"title" is missing.`);

  if (!Array.isArray(lesson.items) || lesson.items.length === 0) {
    problems.push(`"items" needs at least one word or phrase.`);
  } else {
    lesson.items.forEach((item, i) => {
      const label = `Item ${i + 1}${isText(item.id) ? ` (${item.id})` : ""}`;
      if (!isText(item.id)) problems.push(`${label}: "id" is missing.`);
      if (!isText(item.yoruba)) problems.push(`${label}: "yoruba" is missing.`);
      if (!isText(item.english)) problems.push(`${label}: "english" is missing.`);
    });
  }

  if (lesson.culture !== undefined) {
    if (!isText(lesson.culture.title)) problems.push(`"culture.title" is missing.`);
    if (!Array.isArray(lesson.culture.body)) problems.push(`"culture.body" should be a list of paragraphs.`);
  }

  return problems;
}

// ---------- Progress ----------
// Progress is saved in this browser with localStorage (no accounts), as:
//
//   {
//     "level": "beginner",                              the last level opened
//     "lessons": {
//       "beginner/greetings": { "score": 3, "total": 4 }  best quiz score
//     }
//   }
//
// A lesson counts as completed once its quiz has been finished, whatever the
// score, so every lesson listed here is a completed one.

const PROGRESS_KEY = `trybal-progress-${LANGUAGE}`;

// Set when the browser won't save (e.g. storage is blocked or full), so
// progress still works until the page is closed.
let unsavedProgress = null;

function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidResult(result) {
  return (
    isObject(result) &&
    Number.isInteger(result.score) &&
    Number.isInteger(result.total) &&
    result.total > 0 &&
    result.score >= 0 &&
    result.score <= result.total
  );
}

// Always reads the saved copy, so two open tabs don't overwrite each other.
// Anything missing or damaged is ignored rather than breaking the app.
function loadProgress() {
  if (unsavedProgress) return unsavedProgress;

  const progress = { level: null, lessons: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY));
    if (isObject(saved)) {
      if (typeof saved.level === "string") progress.level = saved.level;
      if (isObject(saved.lessons)) {
        for (const [key, result] of Object.entries(saved.lessons)) {
          if (isValidResult(result)) progress.lessons[key] = result;
        }
      }
    }
  } catch (error) {
    console.warn("Couldn't read saved progress:", error);
  }
  return progress;
}

function saveProgress(progress) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    unsavedProgress = null;
  } catch (error) {
    console.warn("Couldn't save progress:", error);
    unsavedProgress = progress;
  }
}

function resetProgress() {
  unsavedProgress = null;
  try {
    localStorage.removeItem(PROGRESS_KEY);
  } catch (error) {
    console.warn("Couldn't reset progress:", error);
  }
}

function hasProgress(progress) {
  return progress.level !== null || Object.keys(progress.lessons).length > 0;
}

function saveLevel(levelId) {
  const progress = loadProgress();
  progress.level = levelId;
  saveProgress(progress);
}

// Returns a lesson's best quiz result, or null if it isn't completed.
function lessonResult(progress, levelId, lessonId) {
  return progress.lessons[`${levelId}/${lessonId}`] || null;
}

// Marks a lesson as completed and keeps the best score. Scores are compared as
// fractions, because a lesson's number of questions can change over time.
// Returns the best result.
function saveQuizResult(lesson, score, total) {
  const progress = loadProgress();
  const previous = lessonResult(progress, lesson.level, lesson.id);
  const best = previous && previous.score / previous.total > score / total ? previous : { score, total };
  progress.lessons[`${lesson.level}/${lesson.id}`] = best;
  saveProgress(progress);
  return best;
}

// ---------- Audio ----------
// Each word has a play button. Buttons start hidden and are only shown once
// the recording is confirmed to exist, so lessons with missing audio still
// work (the button just doesn't appear).

const AUDIO_ROOT = `audio/${LANGUAGE}`;

// Audio file names must be simple (e.g. "good-morning.mp3"): no folders,
// spaces or tone marks.
const SAFE_AUDIO_NAME = /^[a-z0-9][a-z0-9._-]*$/i;

// Returns the path to an item's recording, or null if it has none.
function audioPath(lesson, item) {
  if (typeof item.audio !== "string" || !SAFE_AUDIO_NAME.test(item.audio)) return null;
  return `${AUDIO_ROOT}/${encodeURIComponent(lesson.level)}/${encodeURIComponent(lesson.id)}/${item.audio}`;
}

const SPEAKER_ICON = `
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor"/>
    <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  </svg>`;

// options.visible: show straight away (when we already know the file exists).
// options.ariaLabel: what screen readers announce (default "Listen: <word>").
// options.extraClass: extra CSS class, e.g. for a larger button.
function playButton(src, yoruba, options = {}) {
  if (!src) return "";
  const ariaLabel = options.ariaLabel || `Listen: ${yoruba}`;
  return `
    <button type="button" class="play-button ${options.extraClass || ""}" data-audio-src="${escapeHtml(src)}"
            aria-label="${escapeHtml(ariaLabel)}" ${options.visible ? "" : "hidden"}>
      ${SPEAKER_ICON}<span class="play-label">Listen</span>
    </button>`;
}

// Remembers which recordings exist, so we only check each file once.
const audioAvailable = new Map();

function checkAudio(src) {
  if (!audioAvailable.has(src)) {
    const check = fetch(src, { method: "HEAD" })
      .then((response) => {
        const type = response.headers.get("content-type") || "";
        // Some servers answer a missing file with a web page instead of a 404,
        // so treat an HTML page as "missing". (Don't require an audio/ type:
        // `vercel dev` serves .mp3 files as text/plain, and they still play.)
        return response.ok && !type.startsWith("text/html");
      })
      .catch(() => {
        audioAvailable.delete(src); // network problem: check again next time
        return false;
      });
    audioAvailable.set(src, check);
  }
  return audioAvailable.get(src);
}

// Shows the play button for every recording that exists on the current screen.
function revealAvailableAudio() {
  app.querySelectorAll(".play-button[data-audio-src]").forEach(async (button) => {
    if (await checkAudio(button.dataset.audioSrc)) button.hidden = false;
  });
}

// One shared player, so starting a new word stops the previous one.
const player = new Audio();
let playingButton = null;

function setPlaying(button) {
  if (playingButton) playingButton.classList.remove("is-playing");
  playingButton = button;
  if (button) button.classList.add("is-playing");
}

function stopAudio() {
  player.pause();
  setPlaying(null);
}

function playAudio(button) {
  const src = button.dataset.audioSrc;

  // Tapping the word that is already playing starts it again from the beginning.
  player.pause();
  if (!player.src.endsWith(src)) player.src = src;
  player.currentTime = 0;
  setPlaying(button);

  player.play().catch((error) => {
    // AbortError just means another word was tapped before this one started.
    if (error.name === "AbortError") return;
    console.warn(`Couldn't play ${src}:`, error);
    if (playingButton === button) setPlaying(null);
    button.disabled = true;
    button.querySelector(".play-label").textContent = "Audio unavailable";
  });
}

player.addEventListener("ended", () => setPlaying(null));
player.addEventListener("error", () => {
  if (playingButton) {
    console.warn(`Couldn't load ${playingButton.dataset.audioSrc}`);
    playingButton.disabled = true;
    playingButton.querySelector(".play-label").textContent = "Audio unavailable";
  }
  setPlaying(null);
});

// ---------- Screens ----------
// Each screen returns { title, html } (or a Promise of one, for screens that
// load content). The title is used for the browser tab. A screen can also
// return afterShow(), which runs once its HTML is on the page.

async function homeScreen() {
  const progress = loadProgress();

  // Returning learners go straight to their level. If it can't be loaded or no
  // longer exists, they choose again.
  const level = progress.level ? await loadLevel(progress.level).catch(() => null) : null;

  const start = level
    ? `
        <p><a class="button" href="#/levels/${encodeURIComponent(level.id)}">Continue learning</a></p>
        <p class="muted">Your level: ${escapeHtml(level.title)} &middot; <a href="#/levels">Change level</a></p>`
    : `<p><a class="button" href="#/levels">Start learning</a></p>`;

  const reset = hasProgress(progress)
    ? `<p class="home-reset"><button type="button" class="link-button" data-reset-progress>Reset progress</button></p>`
    : "";

  return {
    title: "Trybal",
    html: `
      <section class="home">
        <h1>Trybal</h1>
        <p class="lead">Learn your heritage language.</p>
        <p class="muted">Yoruba lessons, quizzes and flashcards, with audio from native speakers and the cultural meaning behind the words.</p>
        ${start}
        ${reset}
      </section>
    `,
  };
}

async function levelSelectScreen() {
  const index = await loadIndex();
  const progress = loadProgress();

  const cards = index.levels
    .map(
      (level) => `
        <li>
          <a class="card" href="#/levels/${encodeURIComponent(level.id)}">
            <span class="card-title">${escapeHtml(level.title)}</span>
            ${level.id === progress.level ? `<span class="card-status">Your current level</span>` : ""}
            ${level.description ? `<span class="card-text">${escapeHtml(level.description)}</span>` : ""}
          </a>
        </li>
      `
    )
    .join("");

  return {
    title: "Choose your level - Trybal",
    html: `
      ${backLink("#/", "Home")}
      <h1>Choose your level</h1>
      <p class="muted">Start wherever feels right. You can change level at any time.</p>
      <ul class="card-list">${cards}</ul>
    `,
  };
}

async function lessonListScreen(levelId) {
  const level = await loadLevel(levelId);
  if (!level) return notFoundScreen();

  const lessonIds = Array.isArray(level.lessons) ? level.lessons : [];

  // Load every lesson in this level to get its title and description.
  // A lesson that fails to load is left out (and logged) rather than
  // breaking the whole list.
  const results = await Promise.allSettled(lessonIds.map((id) => loadLesson(level.id, id)));
  const lessons = [];
  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      lessons.push(result.value);
    } else {
      console.warn(`Skipping lesson "${lessonIds[i]}":`, result.reason.message);
    }
  });

  const progress = loadProgress();
  const completedCount = lessons.filter((lesson) => lessonResult(progress, level.id, lesson.id)).length;

  // The tick and best score shown on a completed lesson's card.
  const lessonStatus = (lesson) => {
    const result = lessonResult(progress, level.id, lesson.id);
    if (!result) return "";
    return `<span class="card-status"><span aria-hidden="true">✓</span> Completed &middot; Best score: ${result.score} out of ${result.total}</span>`;
  };

  const list =
    lessons.length === 0
      ? `<p class="muted">No lessons here yet. Check back soon.</p>`
      : `<p class="muted">${completedCount} of ${lessons.length} completed</p>
        <ul class="card-list">${lessons
          .map(
            (lesson) => `
              <li>
                <a class="card" href="#/lessons/${encodeURIComponent(level.id)}/${encodeURIComponent(lesson.id)}">
                  <span class="card-title">${escapeHtml(lesson.title)}</span>
                  ${lessonStatus(lesson)}
                  ${lesson.description ? `<span class="card-text">${escapeHtml(lesson.description)}</span>` : ""}
                </a>
              </li>
            `
          )
          .join("")}</ul>`;

  return {
    title: `${level.title} lessons - Trybal`,
    html: `
      <div class="top-links">
        ${backLink("#/", "Home")}
        <a class="back-link" href="#/levels">Change level</a>
      </div>
      <h1>${escapeHtml(level.title)} lessons</h1>
      ${list}
    `,
    afterShow: () => saveLevel(level.id), // remember it for next time
  };
}

async function lessonScreen(levelId, lessonId) {
  const level = await loadLevel(levelId);
  const listed = level && Array.isArray(level.lessons) && level.lessons.includes(lessonId);
  if (!listed) return notFoundScreen();

  const lesson = await loadLesson(levelId, lessonId);

  const words = lesson.items
    .map(
      (item) => `
        <li class="word-card">
          <div class="word-main">
            <p class="word-yoruba" lang="yo">${escapeHtml(item.yoruba)}</p>
            <p class="word-english">${escapeHtml(item.english)}</p>
            ${item.note ? `<p class="word-note">${escapeHtml(item.note)}</p>` : ""}
          </div>
          ${playButton(audioPath(lesson, item), item.yoruba)}
        </li>
      `
    )
    .join("");

  const culture = lesson.culture
    ? `
      <section class="culture" aria-labelledby="culture-heading">
        <h2 id="culture-heading">${escapeHtml(lesson.culture.title)}</h2>
        ${lesson.culture.body.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
      </section>
    `
    : "";

  return {
    title: `${lesson.title} - Trybal`,
    html: `
      ${backLink(`#/levels/${encodeURIComponent(level.id)}`, `${level.title} lessons`)}
      <h1>${escapeHtml(lesson.title)}</h1>
      ${lesson.description ? `<p class="lead">${escapeHtml(lesson.description)}</p>` : ""}

      <h2>Words and phrases</h2>
      <ul class="word-list">${words}</ul>

      ${culture}

      <section class="lesson-actions">
        <h2>Practise what you've learned</h2>
        <div class="button-row">
          <a class="button button-secondary" href="${lessonHref(level.id, lesson.id)}/flashcards">Flashcards</a>
          ${
            lesson.items.length >= MIN_QUIZ_ITEMS
              ? `<a class="button" href="${lessonHref(level.id, lesson.id)}/quiz">Take the quiz</a>`
              : ""
          }
        </div>
      </section>
    `,
    afterShow: revealAvailableAudio,
  };
}

function lessonHref(levelId, lessonId) {
  return `#/lessons/${encodeURIComponent(levelId)}/${encodeURIComponent(lessonId)}`;
}

// ---------- Quiz ----------
// Questions are built automatically from the lesson's words. Each word gets
// one question, of one of these kinds:
//   "yo-en"   Show the Yoruba, pick the English meaning
//   "en-yo"   Show the English, pick the Yoruba
//   "listen"  Hear the recording, pick the English meaning (only if the audio exists)
// Wrong answers ("distractors") are other words from the same lesson.

const MIN_QUIZ_ITEMS = 2; // need at least one wrong answer to choose from
const MAX_QUIZ_QUESTIONS = 10;
const MAX_OPTIONS = 4;

// Returns a shuffled copy of a list.
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Compares answers ignoring case, spacing and how tone marks were typed.
function sameText(a, b) {
  const clean = (text) => String(text).normalize("NFC").trim().toLowerCase();
  return clean(a) === clean(b);
}

// Builds the options for one question: the right answer plus up to 3 other
// words' answers, with no two options the same. Returns null if there are no
// different wrong answers to offer.
function buildOptions(item, items, field) {
  const distractors = [];
  for (const other of shuffle(items)) {
    if (distractors.length >= MAX_OPTIONS - 1) break;
    if (other === item) continue;
    const text = other[field];
    if (sameText(text, item[field])) continue;
    if (distractors.some((d) => sameText(d.text, text))) continue;
    distractors.push({ text, correct: false });
  }
  if (distractors.length === 0) return null;
  return shuffle([{ text: item[field], correct: true }, ...distractors]);
}

function buildQuestion(lesson, item, type, audioSrc) {
  if (type === "yo-en") {
    const options = buildOptions(item, lesson.items, "english");
    return options && { type, item, audioSrc, options, optionLang: "en" };
  }
  if (type === "en-yo") {
    const options = buildOptions(item, lesson.items, "yoruba");
    return options && { type, item, audioSrc, options, optionLang: "yo" };
  }
  if (type === "listen" && audioSrc) {
    const options = buildOptions(item, lesson.items, "english");
    return options && { type, item, audioSrc, options, optionLang: "en" };
  }
  return null;
}

async function buildQuiz(lesson) {
  const chosen = shuffle(lesson.items).slice(0, MAX_QUIZ_QUESTIONS);

  // Find out which recordings exist, so "listen" questions are only used
  // when there's something to hear.
  const sources = await Promise.all(
    chosen.map(async (item) => {
      const src = audioPath(lesson, item);
      return src && (await checkAudio(src)) ? src : null;
    })
  );

  const questions = [];
  chosen.forEach((item, i) => {
    const types = ["yo-en", "en-yo"];
    if (sources[i]) types.push("listen");
    // Try the kinds in a random order and use the first that works
    // (e.g. "en-yo" can't work if every word has the same Yoruba text).
    for (const type of shuffle(types)) {
      const question = buildQuestion(lesson, item, type, sources[i]);
      if (question) {
        questions.push(question);
        break;
      }
    }
  });
  return questions;
}

// The quiz in progress. Reset each time a quiz screen is opened.
let quiz = null;

async function quizScreen(levelId, lessonId) {
  const level = await loadLevel(levelId);
  const listed = level && Array.isArray(level.lessons) && level.lessons.includes(lessonId);
  if (!listed) return notFoundScreen();

  const lesson = await loadLesson(levelId, lessonId);
  const questions = await buildQuiz(lesson);

  const back = backLink(lessonHref(level.id, lesson.id), `Back to ${lesson.title}`);

  if (questions.length === 0) {
    return {
      title: `${lesson.title} quiz - Trybal`,
      html: `
        ${back}
        <h1>${escapeHtml(lesson.title)} quiz</h1>
        <p class="muted">This lesson doesn't have enough different words for a quiz yet.</p>
      `,
    };
  }

  // Work out where "Continue" goes after the quiz: the next lesson in this
  // level, or back to the lesson list if this was the last one.
  const position = level.lessons.indexOf(lesson.id);
  const nextLessonId = level.lessons[position + 1];
  const continueTo = nextLessonId
    ? { href: lessonHref(level.id, nextLessonId), label: "Next lesson" }
    : { href: `#/levels/${encodeURIComponent(level.id)}`, label: `Back to ${level.title} lessons` };

  return {
    title: `${lesson.title} quiz - Trybal`,
    html: `
      ${back}
      <h1>${escapeHtml(lesson.title)} quiz</h1>
      <div id="quiz"></div>
    `,
    afterShow: () => {
      quiz = { lesson, questions, index: 0, score: 0, answered: false, continueTo };
      showQuestion({ focus: false }); // focus stays on the h1 for the first question
    },
  };
}

function quizPrompt(question) {
  const { type, item, audioSrc } = question;
  if (type === "yo-en") {
    return `
      <p class="quiz-instruction">What does this mean?</p>
      <div class="quiz-prompt">
        <p class="quiz-word" lang="yo">${escapeHtml(item.yoruba)}</p>
        ${playButton(audioSrc, item.yoruba, { visible: true })}
      </div>`;
  }
  if (type === "en-yo") {
    return `
      <p class="quiz-instruction">How do you say this in Yoruba?</p>
      <div class="quiz-prompt">
        <p class="quiz-word">${escapeHtml(item.english)}</p>
      </div>`;
  }
  // "listen": don't reveal the word in the button's label.
  return `
    <p class="quiz-instruction">Listen, then choose what it means.</p>
    <div class="quiz-prompt">
      ${playButton(audioSrc, item.yoruba, {
        visible: true,
        ariaLabel: "Play the recording",
        extraClass: "play-button-large",
      })}
    </div>`;
}

function showQuestion({ focus = true } = {}) {
  const container = document.getElementById("quiz");
  if (!container || !quiz) return;

  const question = quiz.questions[quiz.index];
  const total = quiz.questions.length;
  quiz.answered = false;

  const options = question.options
    .map(
      (option, i) => `
        <li>
          <button type="button" class="quiz-option" data-quiz-answer="${i}"
                  ${question.optionLang === "yo" ? 'lang="yo"' : ""}>
            ${escapeHtml(option.text)}
          </button>
        </li>`
    )
    .join("");

  container.innerHTML = `
    <div class="quiz-progress">
      <h2 id="quiz-question-heading" tabindex="-1">Question ${quiz.index + 1} of ${total}</h2>
      <div class="progress-bar" aria-hidden="true">
        <div class="progress-bar-fill" style="width: ${Math.round((quiz.index / total) * 100)}%"></div>
      </div>
    </div>
    ${quizPrompt(question)}
    <ul class="quiz-options">${options}</ul>
    <div class="quiz-feedback" role="status" aria-live="polite"></div>
    <div class="quiz-next"></div>
  `;

  if (focus) document.getElementById("quiz-question-heading").focus();
}

function answerQuestion(optionIndex) {
  if (!quiz || quiz.answered) return;
  quiz.answered = true;

  const question = quiz.questions[quiz.index];
  const chosen = question.options[optionIndex];
  if (chosen.correct) quiz.score++;

  // Lock the options and colour them: right answer green, wrong pick red.
  document.querySelectorAll(".quiz-option").forEach((button, i) => {
    button.disabled = true;
    const option = question.options[i];
    if (option.correct) button.classList.add("is-correct");
    else if (i === optionIndex) button.classList.add("is-wrong");
  });

  // Always show the full word pair, so the learner sees the answer either way.
  const { item } = question;
  const pair = `<span class="quiz-pair"><span lang="yo">${escapeHtml(item.yoruba)}</span> = ${escapeHtml(item.english)}</span>`;
  document.querySelector(".quiz-feedback").innerHTML = chosen.correct
    ? `<p class="feedback-correct"><strong>Correct!</strong> ${pair}</p>`
    : `<p class="feedback-wrong"><strong>Not quite.</strong> The answer is: ${pair}</p>`;

  const isLast = quiz.index === quiz.questions.length - 1;
  const next = document.querySelector(".quiz-next");
  next.innerHTML = `<button type="button" class="button" data-quiz-next>${isLast ? "See your score" : "Next question"}</button>`;
  next.querySelector("button").focus();
}

function nextQuestion() {
  if (!quiz) return;
  stopAudio();
  if (quiz.index < quiz.questions.length - 1) {
    quiz.index++;
    showQuestion();
  } else {
    showResults();
  }
}

function showResults() {
  const container = document.getElementById("quiz");
  if (!container || !quiz) return;

  const { lesson, score, questions, continueTo } = quiz;
  const total = questions.length;
  const best = saveQuizResult(lesson, score, total);
  const ratio = score / total;
  const message =
    ratio === 1 ? "Perfect score. Excellent work!" : ratio >= 0.7 ? "Well done!" : "Keep practising. You'll get there!";

  container.innerHTML = `
    <section class="quiz-results">
      <h2 id="quiz-results-heading" tabindex="-1">You got ${score} out of ${total}</h2>
      <p class="lead">${message}</p>
      <p class="muted"><span aria-hidden="true">✓</span> Lesson completed &middot; Best score: ${best.score} out of ${best.total}</p>
      <div class="button-row">
        <button type="button" class="button button-secondary" data-quiz-retry>Try again</button>
        <a class="button" href="${continueTo.href}">${escapeHtml(continueTo.label)}</a>
      </div>
    </section>
  `;
  document.getElementById("quiz-results-heading").focus();
}

// Starts the same quiz again with freshly shuffled questions.
async function retryQuiz() {
  if (!quiz) return;
  const { lesson, continueTo } = quiz;
  const questions = await buildQuiz(lesson);
  quiz = { lesson, questions, index: 0, score: 0, answered: false, continueTo };
  showQuestion();
}

function notFoundScreen() {
  return {
    title: "Page not found - Trybal",
    html: `
      <h1>Page not found</h1>
      <p class="muted">We couldn't find that page.</p>
      <p><a class="button" href="#/">Go to home</a></p>
    `,
  };
}

function errorScreen(error) {
  const message =
    error instanceof ContentError ? error.message : "Something went wrong. Please try again.";
  return {
    title: "Something went wrong - Trybal",
    html: `
      <h1>Something went wrong</h1>
      <p class="error-message">${escapeHtml(message)}</p>
      <p>
        <a class="button" href="${escapeHtml(window.location.hash || "#/")}" data-retry>Try again</a>
        <a class="back-link" href="#/">Go to home</a>
      </p>
    `,
  };
}

function loadingScreen() {
  return {
    title: "Loading - Trybal",
    html: `<p class="muted" role="status">Loading&hellip;</p>`,
  };
}

// ---------- Flashcards ----------
// One card per word: Yoruba on the front, English (and the word's note) on
// the back. Tap the card to flip it. After flipping, the learner marks the
// card "Got it" or "Still learning", which moves on to the next card. At the
// end they can go over just the cards they're still learning.

// The deck in progress. Reset each time a flashcards screen is opened.
let deck = null;

function newDeck(lesson, items, backHref) {
  return {
    lesson,
    backHref,
    cards: [...items],
    index: 0,
    flipped: false,
    finished: false,
    marks: new Map(), // item id -> "known" | "learning"
  };
}

async function flashcardsScreen(levelId, lessonId) {
  const level = await loadLevel(levelId);
  const listed = level && Array.isArray(level.lessons) && level.lessons.includes(lessonId);
  if (!listed) return notFoundScreen();

  const lesson = await loadLesson(levelId, lessonId);
  const backHref = lessonHref(level.id, lesson.id);

  return {
    title: `${lesson.title} flashcards - Trybal`,
    html: `
      ${backLink(backHref, `Back to ${lesson.title}`)}
      <h1>${escapeHtml(lesson.title)} flashcards</h1>
      <p class="muted">Tap a card to see what it means.</p>
      <div id="flashcards"></div>
    `,
    afterShow: () => {
      deck = newDeck(lesson, lesson.items, backHref);
      renderDeck();
    },
  };
}

function renderDeck({ focus } = {}) {
  const container = document.getElementById("flashcards");
  if (!container || !deck) return;
  stopAudio();

  if (deck.finished) {
    renderDeckSummary(container);
    return;
  }

  const item = deck.cards[deck.index];
  const total = deck.cards.length;
  const isFirst = deck.index === 0;
  const isLast = deck.index === total - 1;
  const mark = deck.marks.get(item.id);

  container.innerHTML = `
    <div class="flashcard-status">
      <p class="flashcard-count" aria-live="polite">Card ${deck.index + 1} of ${total}</p>
      <button type="button" class="link-button" data-fc="shuffle">Shuffle</button>
    </div>

    <button type="button" class="flashcard ${deck.flipped ? "is-flipped" : ""}" data-fc="flip"
            aria-label="${deck.flipped ? "Show the Yoruba" : "Show the meaning"}">
      <span class="flashcard-inner">
        <span class="flashcard-face flashcard-front" ${deck.flipped ? 'aria-hidden="true"' : ""}>
          <span class="flashcard-label">Yoruba</span>
          <span class="flashcard-text" lang="yo">${escapeHtml(item.yoruba)}</span>
          <span class="flashcard-hint">Tap to flip</span>
        </span>
        <span class="flashcard-face flashcard-back" ${deck.flipped ? "" : 'aria-hidden="true"'}>
          <span class="flashcard-label">English</span>
          <span class="flashcard-text">${escapeHtml(item.english)}</span>
          <span class="flashcard-small" lang="yo">${escapeHtml(item.yoruba)}</span>
          ${item.note ? `<span class="flashcard-note">${escapeHtml(item.note)}</span>` : ""}
        </span>
      </span>
    </button>

    <div class="flashcard-audio">
      ${playButton(audioPath(deck.lesson, item), item.yoruba)}
    </div>

    <div class="flashcard-marks" ${deck.flipped ? "" : "hidden"}>
      <p class="muted">Did you know it?</p>
      <div class="button-row">
        <button type="button" class="button button-secondary ${mark === "learning" ? "is-selected" : ""}" data-fc="learning">Still learning</button>
        <button type="button" class="button ${mark === "known" ? "is-selected" : ""}" data-fc="known">Got it</button>
      </div>
    </div>

    <div class="flashcard-nav">
      <button type="button" class="nav-button" data-fc="prev" ${isFirst ? "disabled" : ""}>&larr; Previous</button>
      ${
        isLast
          ? `<button type="button" class="nav-button" data-fc="finish">Finish</button>`
          : `<button type="button" class="nav-button" data-fc="next">Next &rarr;</button>`
      }
    </div>
  `;

  revealAvailableAudio();

  if (focus) {
    const target =
      container.querySelector(`[data-fc="${focus}"]:not([disabled])`) || container.querySelector(".flashcard");
    target.focus();
  }
}

function renderDeckSummary(container) {
  const total = deck.cards.length;
  const known = deck.cards.filter((item) => deck.marks.get(item.id) === "known").length;
  const learning = deck.cards.filter((item) => deck.marks.get(item.id) === "learning");
  const unmarked = total - known - learning.length;

  const message =
    known === total
      ? "You knew every card. Excellent!"
      : learning.length > 0
        ? "Go over the ones you're still learning, then try the quiz."
        : "Nice work going through the deck.";

  container.innerHTML = `
    <section class="flashcard-summary">
      <h2 id="flashcard-summary-heading" tabindex="-1">You've been through all ${total} cards</h2>
      <ul class="summary-list">
        <li><strong>${known}</strong> got it</li>
        <li><strong>${learning.length}</strong> still learning</li>
        ${unmarked > 0 ? `<li><strong>${unmarked}</strong> not marked</li>` : ""}
      </ul>
      <p class="lead">${message}</p>
      <div class="button-row">
        ${
          learning.length > 0
            ? `<button type="button" class="button" data-fc="review">Review ${learning.length} still learning</button>`
            : ""
        }
        <button type="button" class="button button-secondary" data-fc="restart">Start again</button>
        <a class="button button-secondary" href="${deck.backHref}/quiz">Take the quiz</a>
      </div>
    </section>
  `;
  document.getElementById("flashcard-summary-heading").focus();
}

function flipCard() {
  deck.flipped = !deck.flipped;

  // Flip by changing classes (not redrawing), so the flip animation plays.
  const card = document.querySelector(".flashcard");
  card.classList.toggle("is-flipped", deck.flipped);
  card.setAttribute("aria-label", deck.flipped ? "Show the Yoruba" : "Show the meaning");
  const front = card.querySelector(".flashcard-front");
  const back = card.querySelector(".flashcard-back");
  if (deck.flipped) {
    front.setAttribute("aria-hidden", "true");
    back.removeAttribute("aria-hidden");
  } else {
    back.setAttribute("aria-hidden", "true");
    front.removeAttribute("aria-hidden");
  }
  document.querySelector(".flashcard-marks").hidden = !deck.flipped;
}

function goToCard(index, focus) {
  deck.index = Math.max(0, Math.min(index, deck.cards.length - 1));
  deck.flipped = false;
  renderDeck({ focus });
}

function flashcardAction(action, { keyboard = false } = {}) {
  if (!deck) return;
  const item = deck.cards[deck.index];
  const isLast = deck.index === deck.cards.length - 1;

  switch (action) {
    case "flip":
      flipCard();
      break;
    case "prev":
      if (deck.index > 0) goToCard(deck.index - 1, keyboard ? "flip" : "prev");
      break;
    case "next":
      if (!isLast) goToCard(deck.index + 1, keyboard ? "flip" : "next");
      break;
    case "finish":
      deck.finished = true;
      renderDeck();
      break;
    case "known":
    case "learning":
      deck.marks.set(item.id, action);
      if (isLast) {
        deck.finished = true;
        renderDeck();
      } else {
        goToCard(deck.index + 1, "flip");
      }
      break;
    case "shuffle":
      deck.cards = shuffle(deck.cards);
      goToCard(0, "shuffle");
      break;
    case "restart":
      // Always back to the full lesson, even after reviewing a smaller set.
      deck = newDeck(deck.lesson, deck.lesson.items, deck.backHref);
      renderDeck({ focus: "flip" });
      break;
    case "review": {
      const learning = deck.cards.filter((card) => deck.marks.get(card.id) === "learning");
      deck = newDeck(deck.lesson, learning, deck.backHref);
      renderDeck({ focus: "flip" });
      break;
    }
  }
}

// ---------- Router ----------

// Turns the address hash into a screen, e.g. "#/levels/beginner" -> lessonListScreen("beginner").
function screenForHash(hash) {
  const parts = hash
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent);

  if (parts.length === 0) return homeScreen();
  if (parts[0] === "levels" && parts.length === 1) return levelSelectScreen();
  if (parts[0] === "levels" && parts.length === 2) return lessonListScreen(parts[1]);
  if (parts[0] === "lessons" && parts.length === 3) return lessonScreen(parts[1], parts[2]);
  if (parts[0] === "lessons" && parts.length === 4 && parts[3] === "quiz") return quizScreen(parts[1], parts[2]);
  if (parts[0] === "lessons" && parts.length === 4 && parts[3] === "flashcards") return flashcardsScreen(parts[1], parts[2]);
  return notFoundScreen();
}

function show(screen) {
  stopAudio();
  app.innerHTML = screen.html;
  document.title = screen.title;
  if (screen.afterShow) screen.afterShow();

  // Move keyboard/screen-reader focus to the new screen's heading,
  // and start at the top of the page.
  window.scrollTo(0, 0);
  const heading = app.querySelector("h1");
  if (heading) {
    heading.setAttribute("tabindex", "-1");
    heading.focus();
  }
}

// Counts renders, so a slow screen that finishes loading after the user has
// already moved on doesn't overwrite the newer screen.
let renderCount = 0;

async function render() {
  const thisRender = ++renderCount;

  // Only show "Loading..." if content takes a noticeable time to arrive.
  const loadingTimer = setTimeout(() => {
    if (thisRender === renderCount) show(loadingScreen());
  }, 200);

  let screen;
  try {
    screen = await screenForHash(window.location.hash);
  } catch (error) {
    console.error(error);
    screen = errorScreen(error);
  }

  clearTimeout(loadingTimer);
  if (thisRender === renderCount) show(screen);
}

app.addEventListener("click", (event) => {
  // "Try again" on the error screen re-runs the current screen.
  if (event.target.closest("[data-retry]")) {
    event.preventDefault();
    render();
    return;
  }

  // "Reset progress" on the home screen.
  if (event.target.closest("[data-reset-progress]")) {
    if (window.confirm("Reset your progress? Your completed lessons, quiz scores and level will be cleared. This can't be undone.")) {
      resetProgress();
      render();
    }
    return;
  }

  // Play buttons next to each word.
  const playBtn = event.target.closest(".play-button");
  if (playBtn && !playBtn.disabled) {
    playAudio(playBtn);
    return;
  }

  // Quiz buttons.
  const answerBtn = event.target.closest("[data-quiz-answer]");
  if (answerBtn) {
    answerQuestion(Number(answerBtn.dataset.quizAnswer));
    return;
  }
  if (event.target.closest("[data-quiz-next]")) {
    nextQuestion();
    return;
  }
  if (event.target.closest("[data-quiz-retry]")) {
    retryQuiz();
    return;
  }

  // Flashcard buttons.
  const flashcardBtn = event.target.closest("[data-fc]");
  if (flashcardBtn && !flashcardBtn.disabled) {
    flashcardAction(flashcardBtn.dataset.fc);
  }
});

// Keyboard shortcuts on the flashcards screen: left/right arrows move between cards.
document.addEventListener("keydown", (event) => {
  if (!document.getElementById("flashcards") || !deck || deck.finished) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    flashcardAction("prev", { keyboard: true });
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    flashcardAction("next", { keyboard: true });
  }
});

window.addEventListener("hashchange", render);
render();
