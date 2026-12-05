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

// ---------- Placeholder data ----------
// Stage 4 replaces the lesson list below with data loaded from
// content/yoruba/index.json and the lesson files.

const LEVELS = [
  {
    id: "beginner",
    title: "Beginner",
    description: "New to Yoruba? Start here.",
  },
  {
    id: "intermediate",
    title: "Intermediate",
    description: "You understand some Yoruba and want to build on it.",
  },
  {
    id: "advanced",
    title: "Advanced",
    description: "You can hold a conversation and want to go deeper.",
  },
];

const PLACEHOLDER_LESSONS = {
  beginner: [{ id: "greetings", title: "Greetings" }],
  intermediate: [],
  advanced: [],
};

// ---------- Helpers ----------

const app = document.getElementById("app");

// Makes text safe to put inside HTML (so content can't break the page).
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function findLevel(levelId) {
  return LEVELS.find((level) => level.id === levelId);
}

function findLesson(levelId, lessonId) {
  const lessons = PLACEHOLDER_LESSONS[levelId] || [];
  return lessons.find((lesson) => lesson.id === lessonId);
}

function backLink(href, label) {
  return `<a class="back-link" href="${href}">&larr; ${escapeHtml(label)}</a>`;
}

// ---------- Screens ----------
// Each screen returns { title, html }. The title is used for the browser tab.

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

function levelSelectScreen() {
  const cards = LEVELS.map(
    (level) => `
      <li>
        <a class="card" href="#/levels/${level.id}">
          <span class="card-title">${escapeHtml(level.title)}</span>
          <span class="card-text">${escapeHtml(level.description)}</span>
        </a>
      </li>
    `
  ).join("");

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

function lessonListScreen(levelId) {
  const level = findLevel(levelId);
  if (!level) return notFoundScreen();

  const lessons = PLACEHOLDER_LESSONS[levelId] || [];

  const list =
    lessons.length === 0
      ? `<p class="muted">No lessons here yet. Check back soon.</p>`
      : `<ul class="card-list">${lessons
          .map(
            (lesson) => `
              <li>
                <a class="card" href="#/lessons/${level.id}/${lesson.id}">
                  <span class="card-title">${escapeHtml(lesson.title)}</span>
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

function lessonScreen(levelId, lessonId) {
  const level = findLevel(levelId);
  const lesson = findLesson(levelId, lessonId);
  if (!level || !lesson) return notFoundScreen();

  return {
    title: `${lesson.title} - Trybal`,
    html: `
      ${backLink(`#/levels/${level.id}`, `${level.title} lessons`)}
      <h1>${escapeHtml(lesson.title)}</h1>
      <p class="muted">Lesson content will appear here.</p>
    `,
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

// ---------- Router ----------

// Turns the address hash into a screen, e.g. "#/levels/beginner" -> lessonListScreen("beginner").
function screenForHash(hash) {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);

  if (parts.length === 0) return homeScreen();
  if (parts[0] === "levels" && parts.length === 1) return levelSelectScreen();
  if (parts[0] === "levels" && parts.length === 2) return lessonListScreen(parts[1]);
  if (parts[0] === "lessons" && parts.length === 3) return lessonScreen(parts[1], parts[2]);
  return notFoundScreen();
}

function render() {
  const screen = screenForHash(window.location.hash);
  app.innerHTML = screen.html;
  document.title = screen.title;

  // Move keyboard/screen-reader focus to the new screen's heading,
  // and start at the top of the page.
  window.scrollTo(0, 0);
  const heading = app.querySelector("h1");
  if (heading) {
    heading.setAttribute("tabindex", "-1");
    heading.focus();
  }
}

window.addEventListener("hashchange", render);
render();
