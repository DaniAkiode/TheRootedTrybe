# Trybal

An African language learning web app for Africans in the diaspora. The MVP teaches Yoruba through lessons, quizzes, flashcards, audio pronunciation and cultural meaning.

- Project brief: [project-brief.md](project-brief.md)
- Build plan: [project-build.md](project-build.md)

## Folder structure

```
index.html          Main page
css/                Stylesheets
js/                 JavaScript
content/yoruba/     Lesson content (JSON)
audio/yoruba/       Pronunciation recordings
```

## Running locally

The site is plain HTML, CSS and JavaScript, so there is no build step. You do need a local web server: later stages load lesson files with `fetch`, which doesn't work if you open `index.html` straight from your file explorer.

From the project folder, run **one** of these:

```
npx serve .
```

or

```
python -m http.server 8000
```

Then open the address it prints (for example http://localhost:3000 or http://localhost:8000) in your browser.

## Deployment

The site is hosted on Vercel. Every push to `main` on GitHub deploys automatically.
