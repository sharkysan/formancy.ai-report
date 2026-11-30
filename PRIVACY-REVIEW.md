# Privacy review

Reviewed on 4 November 2026, against the live deployment, and its content security policy on
5 November 2026, once the deploy that writes it had run. The notice that covers this product's
demonstration is formancy.ai's [privacy notice](https://formancy.ai/privacy/), and this file is what
it rests on for Formancy Report.

- **Where it runs.** At [https://formancy.ai/report/](https://formancy.ai/report/), served by the
  Worker `formancy-report-studio`, which serves files and runs no code of its own:
  `apps/studio/wrangler.json` names assets and no script.
- **Cookies, storage and tracking.** Read from the live demonstration: no response sets a cookie,
  and its script uses no browser storage and holds no analytics, Zaraz or Turnstile script.
- **What a visitor types.** It is sent nowhere. The page's code requests only its own files, and
  `apps/studio/scripts/browser-test.mjs` holds that the Studio fetches nothing, and hints no
  connection, outside its own build. On 4 November 2026 its response carried no content security
  policy, unlike the demonstrations of Data and Health. Since
  [0051](docs/decisions/0051-the-demo-is-served-under-a-content-security-policy-that-admits-its-own-files-alone.md)
  the deploy writes one, which refuses the page every connection, and the browser gate serves the
  Studio under it. Read from the live responses on 5 November 2026: the Studio's page, a product
  page and a script of the build each carried the policy `scripts/demo-headers.mjs` states for
  https://formancy.ai/report/, and in Chromium the Studio printed a preview with PDF.js's worker
  started, nothing refused by the policy and nothing requested outside `/report/`.
- **A model's turn.** Since
  [0087](docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)
  a visitor may ask a model for a language's missing words by carrying the request by hand: Copy
  puts it on the visitor's clipboard, the page sends it nowhere, and pasting it into a chat is the
  visitor's own act, under that service's terms; the link to Claude's chat is navigation the visitor
  chooses, opened in a new tab and carrying nothing of the request. What leaves is said beside the
  request. `apps/studio/scripts/gate-translate.mjs` carries a turn through each builder in
  Chromium and counts every request the page makes on the way. Not yet read from the live
  deployment.
- **Cloudflare.** It delivers the demonstration as it delivers the rest of formancy.ai; the privacy
  notice says what it processes and names the safeguards it states for transfers.
- **Consent.** Nothing optional is set or read, so there is nothing to ask consent for.

Nothing re-reads the live deployment: read it again when the demonstration's deployment or
Cloudflare's settings for formancy.ai change, and date what was read.
