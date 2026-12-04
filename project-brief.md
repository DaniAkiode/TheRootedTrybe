# Trybal - Project Brief

## 1. What are we actually building? (Scope)

An African language learning web app that helps Africans in the diaspora learn (or relearn) their heritage language through lessons, quizzes, flashcards, audio pronunciation and the cultural meaning behind words and phrases.

## 2. Who is it for? (Target user)

- Africans in the diaspora who want to connect with their heritage language.
- Learners at any level:
  - **Beginner** - no prior knowledge, starts from the first lesson.
  - **Intermediate / Advanced** - understands some of the language and can skip ahead to their level.

## 3. What's the smallest, simplest version worth shipping (MVP)?

- **Language:** Yoruba only. Build the full app with one language first, then add more by adding content, not code.
- **Lessons** grouped by level (Beginner, Intermediate, Advanced). Users pick the level they start at.
- **Quizzes** at the end of lessons to check understanding.
- **Flashcards** for vocabulary review.
- **Audio pronunciation** recorded by me or a native speaker. Essential for Yoruba, a tonal language where tone changes meaning.
- **Cultural meaning** alongside words and phrases (context, usage, proverbs).
- **Progress saved in the browser** (localStorage). No accounts.

### Content rules
- All lesson content, translations and audio recordings come from me or a native speaker.
- No AI-generated content. Accuracy and correct tone marks matter more than speed.

## 4. What's out of scope for v1?

- Igbo and Swahili (added after Yoruba is working)
- User accounts and login (planned for v2)
- Syncing progress across devices
- AI chatbot / any OpenAI integration
- Speech recognition / pronunciation scoring
- Native mobile apps

## 5. What are we building this with? (Tech stack)

- HTML, CSS, JavaScript (Vanilla)
- Lesson content stored as JSON files
- Audio stored as static files (e.g. .mp3)
- localStorage for progress
- Vercel for hosting

## 6. What's the long-term vision, beyond the MVP?

- **v2:** User accounts so progress is saved and synced across devices.
- **Later:** AI chatbot for practising conversation in the chosen language.
- **Next languages:** Igbo and Swahili, with native-speaker audio for both.
- More African languages after that.

## 7. Team

- Solo project.
