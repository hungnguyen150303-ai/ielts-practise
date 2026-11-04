# IELTS Studio

Local IELTS Academic practice with Listening, Reading, Writing and Speaking. Click **Gửi bài & chấm ngay** to save the attempt, mark objective answers, and run AI feedback in the app.

## Start on Windows

1. Install Node.js 22.13 or newer (includes npm).
2. Run `npm install` in the project directory.
3. Install Codex and sign in with your ChatGPT account. The default mode does not require an API key. Optional settings can go in ignored `.env.local`.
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

Writing assessment uses the existing local Codex ChatGPT sign-in. This application never reads authentication files, copies session tokens, or sends an API key in this mode. Essays are sent to OpenAI for assessment and use the account's Codex limits. Each assessment uses an ephemeral, read-only inference session with shell, apps, MCP servers, hooks and other tools disabled. The local bridge listens on a random loopback port and requires a fresh in-memory token; it is absent from production builds. Reports are stored locally. No practice content is uploaded to the hosted Site or GitHub by the app.

Speaking recordings stay local until you choose to attach them in a chat. The installed Codex model catalog advertises text/image input; a direct audio probe could not hear its input. Therefore the app does not send recordings to that text-only connection or generate pronunciation scores from transcripts. It also cannot inject attachments into this existing conversation.

## Practice and grading

- One original Academic test: 40 Listening questions, 40 Reading questions across 2,461 passage words, two Writing tasks, and 11 recorded Speaking answers across 3 Parts.
- Reading and Writing have persistent 60-minute timers. Objective answers show correct/incorrect answers on completion.
- Default Listening uses browser speech synthesis and is shorter than an official IELTS recording. In practice mode, a matching local audio file can replace each Part. Mock mode links the four Parts and ends with two minutes of checking.
- Speaking has separate record/playback controls per question. Part 2 provides 60 seconds of preparation and stops after 120 seconds; other answers have a 180-second cap.
- Submission saves all originals locally and automatically assesses Writing via the signed-in ChatGPT account.
- Speaking: **Tải gói Speaking** exports individual mono 16 kHz WAV files named by Part/question, the prompts, grading instructions and a feedback JSON schema. Attach the ZIP in a chat that can actually process audio; if ZIP/audio cannot be opened there, extract and attach the WAV files with the instructions. **Sao chép yêu cầu** copies the grading prompt; **Mở ChatGPT** opens ChatGPT without uploading anything.
- Ask for a feedback JSON file, then use **Nhập báo cáo JSON**. The app validates attempt ID, question IDs, duplicate questions, all fields and band ranges before accepting results. Imports are labelled as chat assessments supplied by the learner, rather than authenticated official results. Completed assessments are preserved on duplicate import.
- An atomic local job lease prevents concurrent duplicate assessment of the same part. Completed results are reused. Failures require an explicit retry; missing quota never produces fabricated scores.
- Reports show criterion bands, evidence-based errors/corrections, improvement priorities, suggested answers and transcripts where available. Bands are uncalibrated practice estimates.
- Writing combines the two task results with Task 2 carrying twice the weight. Overall is withheld until both objective sections are complete, both Writing tasks are assessed, and all 11 Speaking samples can be assessed. Missing or inaudible recordings remain unscored.
- Offline submission is queued on the same browser/device. It resumes when connectivity returns while the page remains open, or when the page is reopened with the local server running. This is not a background service when the app/server are closed.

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
node --experimental-vm-modules scripts/check-grading-fixtures.mjs
node scripts/check-chatgpt-flow.mjs
```

Optional live ChatGPT check (one sample essay; uses signed-in plan limits, no API key):

```
node scripts/check-chatgpt-flow.mjs --live
```

Optional live API check, only after explicitly enabling API mode (may incur API charges):

```
node scripts/check-grading-live.mjs
```

Tests use sample/synthetic data and write generated results only to ignored local storage. No automated test records the user's microphone. Build the hosted instructions page using the Sites build helper / `npm run build`.
