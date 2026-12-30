# Build with Codex · evidence pack

**Project** Exam Arena
**Repository owner** [vinsymoyya](https://github.com/vinsymoyya)
**Project start** 10 December 2026, India Standard Time
**Submission artifacts** [live game](https://exam-arena.vinsyoffice.chatgpt.site) · [public repository](https://github.com/vinsymoyya/exam-arena) · [runnable instructions](../README.md#run-it-locally)

## Race and account release · 30 December 2026

The [full app](https://exam-arena.vinsyoffice.chatgpt.site) and [GitHub Pages edition](https://vinsymoyya.github.io/exam-arena/) share the same quiz code. Pages runs guest practice. The full service handles Google sign-in, synced streaks, discussions and uploads.

| Check | Observed result |
| --- | --- |
| Guest gameplay | Selected bronze on Pages, started a 25-question episode, and saw 10 XP and the explanation after a correct answer. Checked the race at 320 CSS pixels locally. |
| Google sign-in | A hosted profile obscured the Google button. After adding an account switch, the in-app browser failed to retrieve a token through FedCM. Google's popup completed the identity exchange on the live app. |
| Streak after sign-out | An approved real Google account started at zero days. A 5/5 Daily Sprint earned gold and 85 XP. The server confirmed one day. Signing out and reloading kept the app in guest mode. Signing back in restored the same player and one day, which survived another reload. |
| Automated coverage | [26 Node checks and 10 browser checks](https://github.com/vinsymoyya/exam-arena/actions/runs/52775407449) passed. Synthetic tests include three separate Google identities and retry after a failed save. [Pages deployment](https://github.com/vinsymoyya/exam-arena/actions/runs/52775836393) succeeded. |

The live check covered one account in the same browser on one day. It did not measure production load or prove a multi-day streak across devices. Scores and trophies stay in the browser. Personal details and sign-in credentials are excluded from this record.

## The eight stages

| Stage | What happened | Evidence |
| --- | --- | --- |
| Understand | The brief identified a learner who wants competitive-exam preparation to feel like play, and an editorial team that needs private access to public contributions. | [README](../README.md), [editorial workflow](EDITORIAL.md) |
| Plan | The launch design paired short topic episodes with a common daily event, worked explanations and a second chance on missed questions. Learner state stays on-device. A separate object store holds resource submissions. | [Game engine](../public/js/game.js), [operations](OPERATIONS.md) |
| Build | Built the responsive learner and editorial interfaces, wrote eight episodes, added a deterministic IST-based sprint, and wired anonymous uploads to a private queue. | [Source](../public), [Worker](../server/app.js), [commits](https://github.com/vinsymoyya/exam-arena/commits/main/) |
| Test | Exercised syllabus filters, timing, keyboard use, responsive layouts, scoring, persistence, submission validation, private download, review decisions and concurrent writes. | [Test suite](../tests), [GitHub Actions](https://github.com/vinsymoyya/exam-arena/actions) |
| Review | Checked browser use and content structure, independently recalculated the numerical answers and reviewed the review-queue API boundaries. | [Core tests](../tests/core.test.mjs), [API tests](../tests/api.test.mjs), [editorial checklist](EDITORIAL.md) |
| Document | Wrote local setup, team contribution procedures, repository instructions, operating guidance and this evidence pack. | [README](../README.md), [AGENTS.md](../AGENTS.md), [operations](OPERATIONS.md) |
| Ship | Prepared a versioned release with no runtime package dependencies. Node runs the same API and UI used by the Worker release. | [Release](https://github.com/vinsymoyya/exam-arena/releases/tag/v1.0.0), [build script](../scripts/build.mjs) |
| Automate | Added a GitHub Actions workflow for push, pull requests and manual runs. The daily question set refreshes by date without needing a scheduler. | [Workflow](../.github/workflows/quality.yml), [daily selection](../public/js/game.js) |

## Codex capabilities and models

- **Codex, GPT-6 family** was used for implementation, automated tests, code and data review, evidence documentation and release tooling. The exact Codex variant was not exposed in the session.
- **Built-in OpenAI ImageGen** produced the original stadium hero and three episode-cover images. The exact model identifier was not exposed.
- **Web search** was used to verify official exam notices and subject references. **Shell and Git** ran checks and established version history. **Playwright** exercised the real browser and file upload UI. **Sites** was used for provisioning and publication. The runtime quiz uses no model calls.
- Repository rules are kept in `AGENTS.md`. The code-work, Sites and imagegen skills were applied during development.

## Image prompts

- **Hero**. A widescreen editorial sports photograph of an Indian woman running in a floodlit midnight stadium, with dark negative space on the left and lime speed arcs on the right. No typography or logos. [Hero asset](../public/assets/arena-hero.webp)
- **Covers**. A three-panel editorial triptych showing India’s heritage Parliament building in amber, an athletics track in teal, and a Himalayan ridge in plum. No typography or logos. [Cover asset](../public/assets/episode-covers.webp)

## Acceptance boundary

The app launch covers six exam families with a starter bank of 48 English-language questions. The project contains original practice questions, references to public material, synthetic test fixtures and generated artwork. Participation eligibility and challenge-window dates are declared by the entrant. Million-user production traffic and formal assistive-technology certification were outside the observed verification.

## Local verification record

- Node.js 24.22.3 passed 12 tests for catalogue integrity, answer calculations, timing, scoring, persistence, API validation, concurrent intake and editorial review.
- Chromium passed three browser tests covering desktop and 320–360px layouts, keyboard play, search, sprint expiry, replay, uploads, downloads and editorial decisions.
- The initial browser run exposed unreliable labels on the subject and decision menus. Explicit label associations corrected the issue, and the next run passed the upload and reviewer flow.
- The public deployment served the home page without a login. The live API accepted an anonymous synthetic text attachment, refused anonymous review access, served the attachment to an authenticated reviewer and persisted a decision. [Live game](https://exam-arena.vinsyoffice.chatgpt.site)

## Season expansion

- [Curriculum and question factory](../public/js/seasons.js) define 500 seasons, 5,000 guided episodes and 1,000 untimed quizzes. [Catalogue tests](../tests/seasons.test.mjs) walk every question slot and check the civil formulas on independent examples.
- [Paper Vault](../public/js/papers.js) links previous GATE, UPSC, APPSC and Kerala PSC material. [The frequency script](../scripts/paper-frequency.py) reruns the keyword counts across six downloaded official GATE Civil papers. The app publishes only summaries and source links.
- [Account and community tests](../tests/social.test.mjs) verify Google ID-token signatures with a synthetic RSA key, nonce replay protection, cross-device streak storage, separate discussion channels and reply ownership.
- The [race engine](../public/js/race.js) turns correct answers into a race against a target pace. [Blender source](../scripts/render-arena.py) generates the runner and three cups. The stadium illustration was created with built-in image generation using a brief for an original Indian sprinter in a lime singlet, racing through a floodlit stadium at twilight with room for the game title on the left.
- [GitHub Actions](../.github/workflows/quality.yml) checks the app. The [Pages release command](OPERATIONS.md#github-pages) publishes only the static public directory to the gh-pages branch. The hosted Worker handles Google sessions, streaks, discussions and resource intake.
- [Exam pattern data](../public/js/exam-pattern-data.js) and [pattern episode tests](../tests/seasons.test.mjs) track the official scheme, timing and score rules of the exams linked from each of the 20 practice tracks. [Browser tests](../tests/browser.test.mjs) exercise the AEE pattern, question feedback and exam navigation for a guest.
- The Node release adds full offline support through local profiles and disk-backed data. [Instructions](../README.md#run-it-locally)

<details>
<summary>Stadium artwork prompt</summary>

Original wide cinematic sports video-game key art, extra-wide 2.6:1 horizontal banner with no lettering whatsoever. A dramatic low-angle 3D game illustration of a determined adult Indian woman sprinter in side three-quarter profile sprinting toward the right at a packed floodlit athletics stadium at twilight. Athletic powerful running posture, sleek sleeveless lime-green competition singlet with black side panels, black track shorts, a flowing long dark ponytail, warm brown skin and orange rimlight, a few flying chartreuse and amber sparks, sweeping lime motion streaks. Deliberate stylized hand-painted sports poster rendering, crisp features and dramatic graphic light shapes, not a photo. Big bold heroic figure concentrated on the RIGHT THIRD, her face in the top right quadrant (roughly 74% across, 36% down), elbow pumping toward camera; crop naturally at mid thigh. Glowing white stadium floodlights, teal night grandstands, warm coral red running lanes with white perspective stripes sweep through the bottom. LEFT HALF of the image is dark petrol-green negative space with only very dim blurred stands and atmosphere for a separate text overlay. No words, no graphics, no logos, no medals, no UI, no watermark. Unmistakably the opening screen art for a polished original arcade athletics game.

[Optimized illustration](../public/assets/stadium.webp)
</details>
