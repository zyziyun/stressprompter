# StressPrompter

A browser teleprompter for people who read English scripts as a second language. Paste a script and every long word shows its stressed syllable. Tech names like Kubernetes, Nginx and Vite show how to say them. The prompter scrolls at a fixed pace or follows your voice, with mirror mode and a live words-per-minute readout.

Live: https://stressprompter.vercel.app

## What it does

- Marks stress offline from the CMU Pronouncing Dictionary, about 125,000 words, shipped as one 0.8 MB gzipped file.
- Adds a curated list of 150 tech, AI and everyday words people often stress wrong. Each has a respelling, IPA, a confidence label, an example sentence and a source link that states the pronunciation. A unit test checks every `dictionary` entry against CMU.
- Leaves well-known names with no such source, like OpenAI or Grafana, unmarked instead of guessing. They are listed in `src/data/unverified.ts`.
- Guesses stress for unknown words with spelling rules and marks them as guesses.
- Flags noun/verb pairs such as REcord and reCORD, picks one from context and lets you switch.
- Prompter with fixed pace, voice follow (beta, Chrome and Edge), mirror, font size, keyboard control and pace warnings.
- Keeps scripts, pitfall words and settings in localStorage. Nothing is uploaded.
- Installable PWA that works offline.
- Pro, a one-time unlock with offline-checked license codes: PDF export, drill sheet, your own words and 50 recent scripts.

## Develop

```bash
npm install
npm run dev
npm test            # unit tests
npm run build       # type check, vite build, word pages and sitemap
npm run test:e2e    # Playwright against the built site
npm run check:data  # is there a newer CMU dictionary, do all term sources still answer
```

CI runs the unit tests, the build and the e2e tests on every push. A weekly job runs `check:data` and fails, which emails the owner, when the dictionary changed upstream or a source link died.

Rebuild the dictionary file after changing `data/cmudict` or `src/data/heteronyms.ts`:

```bash
npm run dict
```

## Configuration

Everything the owner sets lives in `src/config.ts`: the site and repo URLs, the PayPal link, the AdSense client and slot, Vercel Web Analytics, and the license public key. The HTML pages, word pages, sitemap and tests all read the URLs from there. Design tokens live in `src/tokens.css` and are shared by the app, the static pages and the word pages.

## Pro license codes

```bash
npm run license:keygen   # once; private key goes to ~/.config/stressprompter, never into the repo
npm run license:sign -- "order 1234"
```

Paste the printed public key into `src/config.ts`. Email the printed `SP1-...` code to the buyer. Codes are checked in the browser with Ed25519, so there is no server.

## Data and licenses

- CMU Pronouncing Dictionary, Copyright 1993 to 2015 Carnegie Mellon University, BSD-style license, see `data/cmudict/LICENSE`.
- The tech word list in `src/data/terms.ts` was written for this project. Each entry links to its own source.
- App code: MIT, see `LICENSE`.
