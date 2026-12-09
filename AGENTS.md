# Exam Arena

Keep the learner app available without accounts. The reviewer key belongs in environment configuration or the ignored local data directory. Keep contributed material private. Do not publish uploads, reviewer notes or credentials in commits or issue attachments.

- Use Node.js 22+ and the platform APIs for the application. There are no runtime packages.
- Run `npm test`, `npm run build` and `npm run test:browser` for learner or intake changes.
- Write original questions and explanations. For factual questions, include a primary source and locator. Check quantitative answers independently.
- Keep question IDs stable so existing replay queues still work. Use new IDs for materially different questions.
- Keep the UI keyboard-operable and usable at 320 CSS pixels. Respect reduced motion.
- Recheck anonymous play and authenticated review before a public release. Follow the editorial procedure in `docs/EDITORIAL.md`.
