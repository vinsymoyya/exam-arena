# Exam Arena

Exam Arena turns Indian competitive-exam practice into short quiz episodes. Start with a pre-round briefing, play six questions, and learn the reason behind each answer. The Daily Sprint offers five mixed-topic questions that change at midnight India Standard Time. Play it with a 90-second timer or untimed.

**[Play Exam Arena](https://exam-arena.vinsyoffice.chatgpt.site)** · **[Codex evidence pack](docs/CODEX-EVIDENCE.md)** · **[Release and operations](docs/OPERATIONS.md)**

## What you can study

Eight English-language episodes provide 48 original questions across Indian polity, quantitative aptitude, geography, reasoning, modern history, banking, science, and English. Filters mark topic relevance for UPSC, SSC, Railways, Banking, State PSC and Defence preparation. Check the applicable exam notice for the full syllabus.

Anyone can play, use the resource library and submit study resources without an account. XP, quiz history, personal bests and the replay queue stay in your current browser. The game does not collect learner names or emails.

## Run it locally

Requirements are Git and Node.js 22 or later. The app has no runtime package dependencies.

```sh
git clone https://github.com/vinsymoyya/exam-arena.git
cd exam-arena
node scripts/serve.mjs
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The server creates an ignored data directory and prints the local reviewer key's file path. To test editorial review, submit a sample through **Resources**, then open **Editor workspace** and use that key. Local submissions and decisions persist in the data directory.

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
