# LUMI Academy — Your Universe of Knowledge

A local-first personal learning platform with an interactive 3D galaxy dashboard (React, TypeScript, Vite, Three.js / React Three Fiber, IndexedDB, PDF.js, Mammoth.js, PWA). Persian (RTL) is the default language; English is supported.

**No AI API, no API keys, no paid services.** ChatGPT is used through a manual hand-off, and nothing is automatic:

1. Pick an action in **LUMI AI** (or inside any subject → "LUMI AI" tab). LUMI builds a specialized prompt, optionally including library documents, lessons or selected text.
2. Press **Ask ChatGPT** (copies the prompt and opens https://chatgpt.com/) or **Copy prompt**.
3. Submit the prompt in ChatGPT (website or mobile app).
4. Copy ChatGPT's answer and paste it into LUMI.
5. **Validate**, edit if needed, then **Import**. Valid JSON becomes a lesson, flashcards, quiz, study plan, vocabulary set, medical case, research notes, summary or mind map. If it is not valid JSON, the text is saved as a Markdown note.

Imported content is validated and sanitized, rendered as plain text/Markdown, and never executed. Long material is split into parts, with a warning, to respect clipboard and message limits.

## Run

```bash
npm install
npm run dev        # development server
npm run build      # production build -> dist/
npm run preview    # preview the production build
npm run typecheck  # optional strict TypeScript check
```

Requires Node 18+ (Node 20 recommended).

## Deploy to GitHub Pages

1. Create a GitHub repository and push this folder to the `main` branch.
2. In the repo go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. `.github/workflows/deploy.yml` builds and deploys on every push. The app uses relative paths (`base: './'`) and hash routing, so it works under `https://<user>.github.io/<repo>/`.

## Install as an app (PWA)

- **iPhone / iPad (Safari):** Share → Add to Home Screen.
- **Desktop Chrome / Edge:** install icon in the address bar.
- **Android Chrome:** menu → Install app.

The app works offline after the first load. Opening ChatGPT and external article sources needs internet.

## Features

- **3D galaxy dashboard:** the central LUMI star, six planetary systems (Medicine, Aesthetic Medicine, Programming, AI, Research, Language), orbit lines, hover glow, click-to-zoom camera, animated return, pointer parallax, and a reduced-motion setting. The galaxy reflects saved data: planet glow follows completed-lesson progress, moons equal completed lessons (max 8), star sparkles follow the streak, and orbiting gems follow unlocked achievements. There is a non-WebGL fallback.
- **Orbit navigation:** Library, Planner, Calendar, Quizzes, Flashcards, Analytics, LUMI AI, Profile and Settings sit on orbital arcs on both desktop and mobile.
- **Subject workspaces** for every subsection: lessons (manual or imported), notes, flashcards, quizzes and the document library. Per-system tools are added on top:
  - Medicine: clinical cases and calculators (BMI, BSA, Cockcroft-Gault, MAP, corrected calcium).
  - Aesthetic medicine: product library and injection protocols.
  - Programming and AI: code snippets and a project tracker.
  - Research: article records, a PICO builder, research projects and links to PubMed, Europe PMC, Crossref and Google Scholar.
  - Language: vocabulary notebook.
- **Library:** PDF (PDF.js), DOCX (Mammoth), TXT, MD, images, links and notes. It offers search, tags, bookmarks, reading progress, highlights, notes, linking to lessons, and sending selected text to LUMI AI.
- **Learning engine:** SM-2 spaced repetition, MCQ, true/false, short-answer and case questions, timed quizzes, explanations, a mistake collection and weak-topic analysis.
- **Planner:** daily and weekly lists, monthly calendar (Jalali by default in Persian, switchable to Gregorian), goals, Pomodoro (logs sessions), manual session logging, habits and imported ChatGPT study plans.
- **Analytics:** every number is computed from saved data.
- **Backup:** Settings → export or restore a JSON file that includes uploaded files.

## Data and privacy

All data lives in your browser (IndexedDB + LocalStorage). Nothing is sent anywhere unless you copy a prompt yourself. Clearing browser data erases everything, so export backups regularly. Safari may evict site data after long inactivity; installing the PWA and keeping backups reduces that risk.

## Limitations (honest notes)

- ChatGPT cannot be read or called automatically; the hand-off is manual by design.
- EPUB import and scanned-PDF OCR are not implemented (only the text layer of PDFs is extracted).
- The medical calculators are educational. LUMI never verifies guidelines or references, and ChatGPT references must be checked manually.
- There is no automatic push reminder service; the Pomodoro timer uses browser notifications if allowed and the tab is open.
- The 3D scene is generated procedurally (no external textures) for offline use and performance. Use Settings → Graphics quality → Low on older devices.
- Jalali dates use the browser's built-in Intl Persian calendar; tasks are stored with Gregorian ISO dates internally, so backups stay portable.

## Structure

```
src/
  App.tsx            routing + overlay
  galaxy/            3D scene (planets, star, camera rig)
  components/        HUD, orbit nav, planet panel, modal, Markdown renderer
  pages/             library, flashcards, quizzes, planner/calendar, analytics, AI, subject, settings, profile
  ai/                prompts, validation, ChatGPT connector UI
  library/           PDF/DOCX/TXT extraction
  db/                IndexedDB layer + backup
  lib/               SM-2, stats, utils, hooks
  i18n/              fa/en dictionaries
  data/galaxy.ts     systems, subsections, nav
```
