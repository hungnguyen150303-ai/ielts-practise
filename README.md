# IELTS Studio

Local IELTS Academic practice with Listening, Reading, Writing and Speaking. Click **Gửi bài & chấm ngay** to save the attempt, mark objective answers, and run AI feedback in the app.

## Start on Windows

1. Install Node.js 22.13 or newer (includes npm).
2. Run `npm install` in the project directory.
3. Install Codex and sign in with your ChatGPT account. The default mode does not require an API key. Optional settings can go in ignored `.env.local`.
4. Prepare local `small.en` once using the STT setup below (already installed on the current machine).
5. Double-click `Start-IELTS.cmd`, or run `.\Start-IELTS.cmd` in PowerShell. The launcher finds Node.js on PATH, in standard installation folders, or in the installed Codex runtime; it does not require npm when dependencies are already installed. With Node.js/npm on PATH, `npm run dev` also works.
6. Open [IELTS Studio on this computer](http://127.0.0.1:5173). Keep the local server running while practising and grading.

The app binds to loopback. It uses a development-only local sign-in provided by the starter; no external account is required to store local practice data. The hosted Site is a launch/instructions page only. Production APIs reject practice-data access and cannot run AI grading.

## Where private data lives

- `.env.local`: API key and local AI configuration, ignored by Git.
- `.wrangler/` and `.sites-runtime/`: local storage, cache, logs and test artifacts, ignored by Git.
- Browser localStorage: the current text draft and pending offline submission.
- Browser IndexedDB: original Speaking recordings and converted WAV audio.
- Downloaded ZIPs/reports: wherever you choose to save them; avoid adding them to the repository. The default recordings/reports/outputs/backups directories and common audio extensions are ignored.

This repository contains application code, original practice prompts, synthetic test content and a blank `.env.example`. It must not contain API keys, personal attempts, recordings or actual grading reports. Git ignore rules do not disable backups or sync applications configured on your computer.

Writing assessment uses the existing local Codex ChatGPT sign-in. This application never reads authentication files, copies session tokens, or sends an API key in this mode. Essays are sent to OpenAI for assessment and use the account's Codex limits. Each assessment uses an ephemeral, read-only inference session with shell, apps, MCP servers, hooks and other tools disabled. The local bridge listens on a random loopback port and requires a fresh in-memory token; it is absent from production builds. Reports are stored locally. No practice content is uploaded to the hosted Site or GitHub by the app.

The assessor queries Codex's available model catalog before each inference. It keeps a configured model only when listed, otherwise uses the catalog default, with a supported reasoning effort. Provider failures are classified without exposing raw payloads or blaming quota for unrelated errors. Each Writing request carries the exam, task number, full prompt, original answer, word count and Task 1 visual data. Writing is assessed before Speaking audio preparation.

Speaking recordings are transcribed locally with faster-whisper `small.en` (CPU INT8, four threads). Original audio and cached transcripts stay in local storage. Only the transcript, question and Part are sent to Codex for language feedback. The app preserves the original ASR text instead of letting the assessor rewrite it. Recognizers can omit or correct words; uncertain ASR output must not be presented as a confirmed learner mistake.

Speaking through small.en uses an explicit two-criterion practice score: the mean of Lexical Resource and Grammar from the holistic Speaking summary, rounded to 0.5. Fluency & Coherence and Pronunciation remain null and are excluded from the UI and calculation. The score needs all 11 questions processed, usable language in each Part and an assessable summary. Overall practice averages the four skill scores using this transcript-based Speaking estimate; it is labelled separately from official IELTS. Actual audio assessment retains its four-criterion calculation. Low-confidence STT words (below 0.65) are shown as prompts to replay the audio, not as pronunciation mistakes or a pronunciation band. Cached recognition data and completed assessments are reused for existing submissions.

## Practice and grading

- Ten original Academic sets covering cities, communities, travel, conservation, technology, food, sport, learning, culture and energy. Each has 40 Listening questions, 40 Reading questions across 2,150–2,750 passage words, two Writing tasks with its own Task 1 visual (bar, line, table, pie, map or process), and 11 Speaking questions across 3 Parts.
- The full-mock button opens an exam library and confirmation before entering Listening. A fixed exam code always has fixed content. Random recommendations avoid opened/completed exams while unseen ones remain and explicitly label later selections as revision. Independent skill practice uses the same library, with skill-specific coverage and search/filter controls.
- Full mocks run Listening → Reading → Writing → Speaking Prepare → Speaking → final submission. Objective answers are withheld until the full mock ends; the server rejects submission with fewer than four completed skills. Interrupted mock drafts remain resumable and are stored separately from independent practice.
- Select the set in the dashboard library. Drafts are saved separately by exam; marking, exports and history use the submitted exam’s own answers, chart and prompts.
- History shows saved work and feedback without implying a complete band. Hide an unwanted attempt with its × control and use Undo to restore it. Old synthetic attempts were archived locally. Automated fixtures have separate draft storage and never appear in learner history.
- Reading and Writing have persistent 60-minute timers. Objective answers show correct/incorrect answers on completion.
- Listening uses a structured delivery plan: narrator instructions, separate dialogue turns and role-to-voice assignment. Labels such as Receptionist, Tutor and Student A are metadata and never spoken. All four Parts advance automatically; preview/check pauses are part of the plan, not an extra between-Part delay. Parts 1–3 have grouped preview/check periods; Part 4 has one preview and an uninterrupted talk. The final two-minute review starts only after the final spoken instruction, then advances a mock to Reading. These are explicit practice timings, not a claim that every official recording uses identical pauses.
- The script is original and may be shorter than an authentic test. Actual voices depend on the English voices available in the browser; there is no silent substitution of a broken one-voice reading with a claim of official audio. Practice allows pause/restart, while an active mock does not offer seeking during playback. When playback is stopped, the selected Part can be replayed from its first instruction without clearing answers. Checkpoints retain the current sentence or pause across reload; recovery may repeat the interrupted sentence.
- Revised dialogue blocks align question order with the conversation. Answer keys and question numbering stay unchanged, preserving earlier objective scores. New exports and post-test transcripts use the delivered revision. The mismatched local-audio upload was removed.
- Speaking has separate record/playback controls per question. Part 2 provides 60 seconds of preparation and stops after 120 seconds; other answers have a 180-second cap.
- Submission saves all originals locally and automatically assesses Writing via the signed-in ChatGPT account.
- Speaking starts with **Prepare**: play the speaker sample, record a 5–15-second microphone sample, stop to automatically see a small.en transcript, then confirm that the sound and recognition are acceptable. The OK button opens the question list only after both checks. Preparation audio/transcripts are temporary and never graded.
- Each question keeps its own recording. **Gửi bài & chấm ngay** normalizes submitted recordings, runs small.en once per question, sends the transcript with its exact question and Part to Codex, and creates a per-Part summary. Completed transcripts are cached separately, so retrying interrupted feedback does not repeat STT.
- Grading polls local status while an inference request runs. Speaking displays the actual number of cached transcripts, current question/Part, recognition versus assessment phase and elapsed time; it does not invent within-recording percentages. A failed assessment can be retried after configuration repair without repeating completed work or transcription.
- An atomic local job lease prevents concurrent duplicate assessment of the same part. Completed results are reused. Failures require an explicit retry; missing quota never produces fabricated scores.
- Reports show criterion bands, evidence-based errors/corrections, improvement priorities, suggested answers and transcripts where available. Bands are uncalibrated practice estimates.
- Writing combines the two task results with Task 2 carrying twice the weight. Overall practice needs both objective sections completed, both Writing tasks assessed, all 11 Speaking questions processed and usable evidence in each Part. Unassessable recordings are never given invented bands; absent Part evidence keeps Speaking and Overall blank. Transcript and audio score bases are labelled in both the UI and downloaded report.
- Offline submission is queued on the same browser/device. It resumes when connectivity returns while the page remains open, or when the page is reopened with the local server running. This is not a background service when the app/server are closed.

## Local small.en setup

The current Windows installation lives under `%LOCALAPPDATA%/IELTSStudio/stt`, outside the Git checkout and OneDrive project folder. The former separate STT test server and UI have been retired; use Speaking Prepare in IELTS Studio.

On another machine, install Python 3.12, then run these PowerShell commands from the repository:

```powershell
python -m venv "$env:LOCALAPPDATA/IELTSStudio/stt/venv"
& "$env:LOCALAPPDATA/IELTSStudio/stt/venv/Scripts/python.exe" -m pip install -r scripts/stt/requirements.txt
& "$env:LOCALAPPDATA/IELTSStudio/stt/venv/Scripts/python.exe" scripts/stt/download-model.py
```

Restart IELTS Studio after installation. `IELTS_STT_HOME` and `IELTS_STT_PYTHON` can override the defaults in ignored `.env.local`. Inference is offline and CPU-only; it does not install GPU drivers. Audio is written into a temporary local folder and removed after recognition. Assessment transcripts and reports persist only in local practice storage. The model/runtime files must never be committed.

## Optional OpenAI API mode

The default is `IELTS_GRADING_PROVIDER=chatgpt`. No API credits are used by this path. An existing API key in `.env.local` stays unused unless you explicitly set `IELTS_GRADING_PROVIDER=api` and `IELTS_AI_ENABLED=1`.

The optional API mode supports automatic audio assessment using `gpt-audio-1.5` and text using `gpt-5.4-mini`. It requires separate API quota. Only this mode sends recordings automatically to OpenAI. API credentials stay server-side and calls set `store: false`; this is not a promise of zero provider retention.

A valid API key does not guarantee available API credits. For `credit_balance_exhausted` / `insufficient_quota`, check [API billing](https://platform.openai.com/settings/organization/billing) and [usage limits](https://platform.openai.com/settings/organization/limits). Changing the model or rotating a valid key does not restore exhausted credits.

References: [Codex App Server](https://learn.chatgpt.com/docs/app-server), [Codex configuration](https://learn.chatgpt.com/docs/config-file/config-reference), [OpenAI audio input](https://developers.openai.com/api/docs/guides/audio-chat-completions), [IELTS scoring](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail).

## Checks

With the local server running:

```
node node_modules/typescript/bin/tsc --noEmit
node --experimental-strip-types scripts/check-assessment.mjs
node --experimental-strip-types scripts/check-practice.mjs
node scripts/check-codex-assessor.mjs
node --experimental-vm-modules scripts/check-grading-fixtures.mjs
node --experimental-vm-modules scripts/check-exams.mjs
node --experimental-strip-types scripts/check-mock.mjs
node --experimental-vm-modules scripts/check-listening.mjs
node --experimental-vm-modules scripts/check-listening-player.mjs
node scripts/check-chatgpt-flow.mjs # local silence fixture; no inference quota
```

Optional live STT + ChatGPT check (supply a synthetic mono 16 kHz PCM WAV, under 25 seconds; uses signed-in plan limits, no API key):

```
node scripts/check-chatgpt-flow.mjs --audio=PATH_TO_SYNTHETIC_WAV
```

Optional live API check, only after explicitly enabling API mode (may incur API charges):

```
node scripts/check-grading-live.mjs
```

Tests use sample/synthetic data in isolated memory or a hidden fixture namespace in ignored local storage; they never replace the learner’s current draft. No automated test records the user's microphone. Build the hosted instructions page using the Sites build helper / `npm run build`.

## Content provenance

All ten built-in exams are original, uncalibrated practice material, not copies of Cambridge books or official IELTS papers. The library links to [Cambridge English preparation](https://www.cambridgeenglish.org/exams-and-tests/ielts/preparation/), [IELTS Academic sample tasks](https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test), and [IDP familiarisation](https://ielts.idp.com/about/ielts-familiarisation-tests) for authentic external materials. Their test formats and task categories informed the app; their copyrighted test texts and recordings are not mirrored. New sets contain distinct passages, scripts, Writing prompts and Speaking questions; content checks detect exact repeats across the bank. Listening remains explicitly labelled shorter synthesized practice audio, not an authentic 30-minute Cambridge recording.
