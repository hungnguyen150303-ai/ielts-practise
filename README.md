# IELTS Studio

Local IELTS Academic practice with Listening, Reading, Writing and Speaking. Click **Gửi bài & chấm ngay** to save the attempt, mark objective answers, and run AI feedback in the app.

## Start on Windows

1. Install Node.js 22.13 or newer (includes npm).
2. Run `npm install` in the project directory.
3. Copy `.env.example` to `.env.local`, and configure your OpenAI API key locally. Never commit `.env.local`.
4. Double-click `Start-IELTS.cmd`, or run `npm run dev`.
5. Open [IELTS Studio on this computer](http://127.0.0.1:5173). Keep the local server running while practising and grading.

The app binds to loopback. It uses a development-only local sign-in provided by the starter; no external account is required to store local practice data. The hosted Site is a launch/instructions page only. Production APIs reject practice-data access and cannot run AI grading.

## Where private data lives

- `.env.local`: API key and local AI configuration, ignored by Git.
- `.wrangler/` and `.sites-runtime/`: local storage, cache, logs and test artifacts, ignored by Git.
- Browser localStorage: the current text draft and pending offline submission.
- Browser IndexedDB: original Speaking recordings and converted WAV audio.
- Downloaded ZIPs/reports: wherever you choose to save them; avoid adding them to the repository. The default recordings/reports/outputs/backups directories and common audio extensions are ignored.

This repository contains application code, original practice prompts, synthetic test content and a blank `.env.example`. It must not contain API keys, personal attempts, recordings or actual grading reports. Git ignore rules do not disable backups or sync applications configured on your computer.

When you request AI assessment, the local backend sends the relevant essay or audio to OpenAI using the key from `.env.local`. The key is never delivered to browser JavaScript. API requests use `store: false`; this is not a promise of zero provider retention. No practice content is uploaded to the hosted Site or GitHub by the app.

## Practice and grading

- One original Academic test: 40 Listening questions, 40 Reading questions across 2,461 passage words, two Writing tasks, and 11 recorded Speaking answers across 3 Parts.
- Reading and Writing have persistent 60-minute timers. Objective answers show correct/incorrect answers on completion.
- Default Listening uses browser speech synthesis and is shorter than an official IELTS recording. In practice mode, a matching local audio file can replace each Part. Mock mode links the four Parts and ends with two minutes of checking.
- Speaking has separate record/playback controls per question. Part 2 provides 60 seconds of preparation and stops after 120 seconds; other answers have a 180-second cap.
- Submission saves all originals locally, then runs resumable assessments: two Writing tasks, each Speaking recording, and a holistic Speaking summary.
- An atomic local job lease prevents concurrent duplicate assessment of the same part. Completed results are reused. Failures require an explicit retry; missing quota never produces fabricated scores.
- Reports show criterion bands, evidence-based errors/corrections, improvement priorities, suggested answers and transcripts where available. Bands are uncalibrated practice estimates.
- Writing combines the two task results with Task 2 carrying twice the weight. Overall is withheld until both objective sections are complete, both Writing tasks are assessed, and all 11 Speaking samples can be assessed. Missing or inaudible recordings remain unscored.
- Offline submission is queued on the same browser/device. It resumes when connectivity returns while the page remains open, or when the page is reopened with the local server running. This is not a background service when the app/server are closed.

## OpenAI API setup

The default text model is `gpt-5.4-mini`; actual audio is assessed by `gpt-audio-1.5`. Models can be configured server-side in `.env.local`. Set `IELTS_AI_ENABLED=0` to disable AI assessment.

A valid API key does not guarantee available API credits. For `credit_balance_exhausted` / `insufficient_quota`, check [API billing](https://platform.openai.com/settings/organization/billing) and [usage limits](https://platform.openai.com/settings/organization/limits). Do not rotate a valid key to fix exhausted credits. A smaller model such as `gpt-6-luna` can be considered for separate simple text experiments; switching models does not restore exhausted quota, and audio requires a model with audio input support.

References: [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [audio input](https://developers.openai.com/api/docs/guides/audio-chat-completions), [IELTS scoring](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail).

## Checks

With the local server running:

```
node node_modules/typescript/bin/tsc --noEmit
node --experimental-strip-types scripts/check-assessment.mjs
node --experimental-strip-types scripts/check-practice.mjs
node --experimental-vm-modules scripts/check-grading-fixtures.mjs
```

Optional live assessment check (calls OpenAI and may incur charges):

```
node scripts/check-grading-live.mjs
```

Tests use sample/synthetic data and write generated results only to ignored local storage. No automated test records the user's microphone. Build the hosted instructions page using the Sites build helper / `npm run build`.
