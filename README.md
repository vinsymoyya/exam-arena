# Exam Arena

Exam Arena turns Indian competitive-exam preparation into sports-themed practice rounds. Each of the 500 seasons has ten 25-question episodes and two untimed 35-question quizzes. The 90-second Daily Sprint refreshes at midnight India Standard Time.

**[Play Exam Arena](https://exam-arena.vinsyoffice.chatgpt.site)** · **[Codex evidence pack](docs/CODEX-EVIDENCE.md)** · **[Release and operations](docs/OPERATIONS.md)**

The [GitHub Pages edition](https://vinsymoyya.github.io/exam-arena/) runs guest practice and saves scores in that browser. For account streaks, sign in on the full app before starting your round. Pages opens the full app for Google login, discussions and uploads.

Pick a race target before a practice round. Correct answers move your runner, and the pacer advances with each question. Bronze takes 60%, silver takes 80%, and gold takes a perfect score. Your best cup per episode or quiz appears in **My Stats**. The Daily Sprint keeps answers hidden until the finish.

## What you can study

The English-language library spans 20 tracks from entry-level exams to UPSC Civil Services & CSAT. Civil Engineering has dedicated APPSC AEE, TGPSC AEE, state AE, UPSC ESE, GATE, SSC JE, RRB JE, irrigation and municipal tracks. Mechanical, electrical, electronics and computing tracks cover other technical subjects. The 160,000 season slots combine curated concepts with parameterized original practice variants. Check the official notifications for the complete syllabi.

[Exam Patterns](https://exam-arena.vinsyoffice.chatgpt.site/#patterns) covers every track. Each exam episode explains its published cycle, papers, marks, timing and selection rules, then lets you practise with 25 questions. Open it from the main navigation or the exam’s season.

The Paper Vault contains 50 official-paper study packs, with linked past papers or answer keys and original worked drills. Its frequency view counts keywords across 390 questions in six official GATE Civil PDFs from 2023–25.

Anyone can play or submit study resources as a guest. Sign in to save your streak and join threaded discussions. XP, personal bests and the replay queue live in browser storage. Unfinished rounds can resume after a refresh in the same tab.

## Run it locally

Install Node.js 22 or later. On Windows, download and extract the [release ZIP](https://github.com/vinsymoyya/exam-arena/releases/download/v1.3.1/Exam-Arena-v1.3.1.zip), then double-click `start-exam-arena.cmd`. Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Keep the launcher window open while you use the app.

You can also run this from a checkout or extracted release:

```sh
git clone https://github.com/vinsymoyya/exam-arena.git
cd exam-arena
node scripts/serve.mjs
```

The app has no runtime package dependencies. On the local server, open **Sign in → Create local profile** to enable streaks and posts with a username and passphrase. Profiles, streaks, discussions and resource uploads persist under `.arena/local`. The **Resources** editor workspace uses the separate reviewer key whose path the server prints. External references require internet access.

Google sign-in is available when the launcher has a configured Google Web client. It uses an internet connection and saves the streak to the service you signed in to. See [Google setup and storage costs](docs/OPERATIONS.md#storage-cost).

## Check a change

```sh
npm test
npm run build
npm install --no-save --package-lock=false playwright@1.56.1
npx playwright install chromium firefox webkit
npm run test:browser
```

See [the editorial procedure](docs/EDITORIAL.md) for sourcing, reviewing, and publishing new questions.

## Project layout

| Path | Purpose |
| --- | --- |
| `public/` | Learner app, question catalogue and reviewer UI |
| `server/app.js` | Worker routes for gameplay assets, anonymous intake and private review |
| `scripts/` | Build, local server and local storage adapter |
| `tests/` | Game, content, API and browser tests |
| `.github/workflows/quality.yml` | Automated tests and build checks |
| `docs/` | Challenge evidence, operations and editorial workflow |

The bundled Barlow Condensed and DM Sans fonts have their own SIL Open Font License files in `public/assets/`. Exam Arena is an independent study project.
