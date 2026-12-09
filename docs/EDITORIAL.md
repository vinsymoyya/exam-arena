# Editorial review

1. Go to **Resources → Suggest a study resource**. Give it a title and subject. Add a public HTTPS source, a PDF, PNG, JPG or UTF-8 text attachment up to 4 MiB, or both. Include relevant page numbers or the concept an editor should check. Share only material you have permission to share.
2. Keep the receipt ID for troubleshooting. Files and notes enter the private queue and are visible only to editors with a review key.
3. Open **Resources → Editor workspace** and enter the shared review key. Check the publisher, date, syllabus relevance, accuracy and reuse permission. Treat attachments as untrusted. Download only when needed and follow the team's document-handling procedure. Use the official publisher's copy where available.
4. Record **Approve as reference**, **Needs more evidence**, or **Decline**, plus a note. An approval means editors can use the material as a reference. It does not publish the upload or change the question bank. Decisions remain attached to their receipt, with a timestamp.
5. Write fresh questions and explanations in `public/js/content.js`. Give each a stable ID. For a fact, add a primary source and a page, article, section or other locator. For a calculation, include enough working to reconstruct the answer. Verify each distractor and read scoring and explanations in the browser.
6. Submit the question change for source review and let GitHub Actions run before releasing the updated catalogue.

## Coverage and language

- Use exam tags for relevant topics. An exam filter does not imply full coverage of its notification or papers.
- Use specific notices for state-by-state or post-by-post coverage as those episodes are added.
- Update exam-pattern episodes in `public/js/exam-pattern-data.js`. Record the exact cycle and scheme locator. Check any corrigenda, post-specific paper choices, qualifying stages, merit totals, and marking rules before publishing. Use a new episode ID when a new cycle materially changes the answers.
- The launch bank is written in English. Preserve the intended answer if translating an episode later.
