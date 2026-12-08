# StressPrompter

A browser teleprompter for people who read English scripts as a second language. Paste a script and every long word shows its stressed syllable. Tech names like Kubernetes, Nginx and Vite show how to say them. The prompter scrolls at a fixed pace or follows your voice, with mirror mode and a live words-per-minute readout.

Live: https://stressprompter.vercel.app

## What it does

- Marks stress offline from the CMU Pronouncing Dictionary, about 125,000 words, shipped as one 0.8 MB gzipped file.
- Adds a curated list of 350 tech, AI and everyday words people often stress wrong. Each has a respelling, IPA, a confidence label, an example sentence and a source link that states the pronunciation. Many also show the common wrong version. A unit test checks every `dictionary` entry against CMU.
- Leaves well-known names with no such source, like OpenAI or Grafana, unmarked instead of guessing. They are listed in `src/core/data/unverified.ts`. Anyone can suggest a word with a source through the issue form.
- Guesses stress for unknown words with spelling rules and marks them as guesses.
- Flags noun/verb pairs such as REcord and reCORD, picks one from context and lets you switch.
- Prompter with fixed pace, voice follow (beta, Chrome and Edge), mirror, font size, keyboard control and pace warnings.
- Keeps scripts, pitfall words and settings in localStorage. Nothing is uploaded.
- Installable PWA that works offline.
- In English, Chinese, French and Spanish: `/`, `/zh/`, `/fr/`, `/es/`, with localized word pages, hreflang and a language switcher on every page. `?lang=zh` on any link picks a language; visitors with no saved choice get their browser language.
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

CI runs the unit tests, the build and the e2e tests on every push. A weekly job runs `check:data`. A newer CMU dictionary is rebuilt, tested and opened as a pull request. A dead source link opens an issue. For the pull request, allow GitHub Actions to create pull requests in the repo settings.

Rebuild the dictionary file after changing `data/cmudict` or `src/core/data/heteronyms.ts`:

```bash
npm run dict
```

## Configuration

Everything the owner sets lives in `src/core/config.ts`: the site and repo URLs, the PayPal link, the AdSense client and slot, Vercel Web Analytics, and the license public key. The HTML pages, word pages, sitemap and tests all read the URLs from there. Colors come from Radix Colors and live in `src/core/tokens.ts`. `npm run tokens` writes `src/tokens.css`, which the app, the static pages and the word pages share.

## Layout

`src/core` holds everything that does not touch the DOM: data, stress logic, storage behind a key-value interface, i18n messages and design tokens. A mini program, Expo or Tauri shell can import it as is. `src/ui` and `src/main.ts` are the web shell. The build also writes `dist/data/terms.json`, one static content file with every term, example and translated note.

## Chrome extension

`extension/` is a Chrome side panel that runs the same `analyze` and `renderTokens` on text from any page. Select text in Notion, a web page or slides, then click the toolbar icon and press Use selection, right-click and pick Mark stress in StressPrompter, or press Alt+Shift+S. Google Docs draws text on a canvas, so there you copy and paste. It bundles the CMU dictionary, keeps pitfall words in `chrome.storage.local` and shows the same word of the day as `dist/word-of-day.json`.

```bash
npm run build:ext   # dist-extension/, load it at chrome://extensions with Load unpacked
npm run test:ext    # Playwright loads the built extension into Chromium
npm run pack:ext    # stressprompter-extension.zip for the Chrome Web Store
```

The build also writes `dist/word-of-day.json`: today and the next 30 days from `src/core/data/daily.ts`, for a future home-screen widget.

## Pro license codes

```bash
npm run license:keygen   # once; private key goes to ~/.config/stressprompter, never into the repo
npm run license:sign -- "order 1234"
```

Paste the printed public key into `src/core/config.ts`. Email the printed `SP1-...` code to the buyer. Codes are checked in the browser with Ed25519, so there is no server.

## Data and licenses

- CMU Pronouncing Dictionary, Copyright 1993 to 2015 Carnegie Mellon University, BSD-style license, see `data/cmudict/LICENSE`.
- The tech word list in `src/core/data/terms.ts` was written for this project. Each entry links to its own source.
- App code: MIT, see `LICENSE`.
