// Trybal - main app script
//
// The app is a single page. Each "screen" is drawn into <main id="app">
// based on the part of the address after the # (the "hash"):
//
//   #/                             Home
//   #/levels                       Level select
//   #/levels/beginner              Lesson list for a level
//   #/lessons/beginner/greetings   A single lesson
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

function playButton(src, yoruba) {
  if (!src) return "";
  return `
    <button type="button" class="play-button" data-audio-src="${escapeHtml(src)}"
            aria-label="Listen: ${escapeHtml(yoruba)}" hidden>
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

function homeScreen() {
  return {
    title: "Trybal",
    html: `
      <section class="home">
        <h1>Trybal</h1>
        <p class="lead">Learn your heritage language.</p>
        <p class="muted">Yoruba lessons, quizzes and flashcards, with audio from native speakers and the cultural meaning behind the words.</p>
        <p><a class="button" href="#/levels">Start learning</a></p>
      </section>
    `,
  };
}

async function levelSelectScreen() {
  const index = await loadIndex();

  const cards = index.levels
    .map(
      (level) => `
        <li>
          <a class="card" href="#/levels/${encodeURIComponent(level.id)}">
            <span class="card-title">${escapeHtml(level.title)}</span>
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

  const list =
    lessons.length === 0
      ? `<p class="muted">No lessons here yet. Check back soon.</p>`
      : `<ul class="card-list">${lessons
          .map(
            (lesson) => `
              <li>
                <a class="card" href="#/lessons/${encodeURIComponent(level.id)}/${encodeURIComponent(lesson.id)}">
                  <span class="card-title">${escapeHtml(lesson.title)}</span>
                  ${lesson.description ? `<span class="card-text">${escapeHtml(lesson.description)}</span>` : ""}
                </a>
              </li>
            `
          )
          .join("")}</ul>`;

  return {
    title: `${level.title} lessons - Trybal`,
    html: `
      ${backLink("#/levels", "Levels")}
      <h1>${escapeHtml(level.title)} lessons</h1>
      ${list}
    `,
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
    `,
    afterShow: revealAvailableAudio,
  };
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

  // Play buttons next to each word.
  const playBtn = event.target.closest(".play-button");
  if (playBtn && !playBtn.disabled) playAudio(playBtn);
});

window.addEventListener("hashchange", render);
render();
