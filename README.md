# QUIZORA AI — Turn Your Notes Into Knowledge

QUIZORA AI is a full-stack educational web application that converts student study notes (pasted text or uploaded `.txt`, `.md`, `.csv`, `.json`, and `.pdf` files) into interactive multiple-choice quizzes powered by Google's Gemini API (`@google/genai`), complete with adaptive difficulty, optional countdown timers, weak-topic detection, targeted AI revision drills, and Firebase cloud persistence.

## Key Features
- **Notes Studio & Document Extraction**: Paste notes directly or upload study files (including PDF extraction via Gemini multimodal processing). Includes 3 curated sample study note sets for instant demonstration.
- **Smart Difficulty & Quiz Configuration**: Choose `5`, `10`, or `15` questions across `Easy`, `Medium`, and `Hard` difficulty tiers, plus an optional **Time Challenge** countdown mode.
- **Interactive Quiz Workspace**: Single-question focus, keyboard shortcuts (`1`–`4`), Previous/Next navigation, question navigator strip, unanswered-question confirmation, and double-submission protection.
- **Results Dashboard**: Full score summary, accuracy percentage, time spent, and filterable question-by-question answer review with note-grounded explanations.
- **Weak Topics & AI Revision**: Automatically detects concepts from missed questions and generates fresh diagnostic revision quizzes focused on those weak areas.
- **Performance Dashboard & Cloud Sync**: Tracks quiz attempts, accuracy progression charts, and saved notes locally with optional Google Sign-In synchronization to Firebase Firestore.

## Project Structure
- `server.ts` — Express backend hosting `/api/quiz/generate`, `/api/quiz/revision`, `/api/notes/extract`, and Vite dev/static serving.
- `src/App.tsx` — Root application state, quiz lifecycle, weak-topic aggregation, and Firebase sync.
- `src/components/` — Modular views (`WelcomeDashboard`, `NotesStudio`, `InteractiveQuiz`, `ResultsDashboard`, `WeakTopicsRevision`, `PerformanceDashboard`, `TopBar`, `ErrorBoundary`).
- `src/lib/firebase.ts` — Firebase Auth & Firestore client SDK integration with structured error handling.
- `src/lib/storage.ts` — Local storage fallback and sample educational notes.
- `firebase-blueprint.json` & `firestore.rules` — Firestore schema blueprint and hardened security rules.

## Setup & Execution

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env` and set your server-side `GEMINI_API_KEY`:
   ```env
   GEMINI_API_KEY="your-gemini-api-key"
   ```
   Never expose `GEMINI_API_KEY` in client-side code or commit `.env` to GitHub.
3. **Run in development**:
   ```bash
   npm run dev
   ```
4. **Build and run in production**:
   ```bash
   npm run build
   npm start
   ```

## Gemini API Integration
All `@google/genai` SDK calls execute exclusively on the server inside `server.ts` using the Interactions API (`ai.interactions.create`) with `gemini-4-hydrogen` and structured JSON schema enforcement (`response_format`), ensuring strict grounding in the submitted study notes and graceful retry/error handling.

## Firebase Integration
QUIZORA AI uses Firebase Authentication (Google Sign-In) and Cloud Firestore (`firebase-applet-config.json` and `firestore.rules`) to store per-user profiles (`/users/{userId}`), immutable quiz attempts (`/users/{userId}/quizAttempts/{attemptId}`), and saved notes (`/users/{userId}/notes/{noteId}`). Guest users can still run quizzes and track local progress via `localStorage`.
