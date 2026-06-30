# PDP Nano Assistant

A console-loadable assistant that answers questions about the product page it sits on,
using Chrome's **local Gemini Nano** (Prompt API). No product content is sent to any
cloud LLM.

## How it works

```
console snippet  →  public/pdp-assistant.js (hosted on Vercel)
                       ├─ extractor.js  reads product facts from the live DOM
                       │                 (JSON-LD → __NEXT_DATA__ → DOM/meta)
                       ├─ prompt.js     builds a grounded system prompt
                       ├─ nano.js       LanguageModel session (on-device)
                       └─ ui.js         Shadow-DOM chat widget + all states
```

- **Grounded:** the model is told to answer only from the extracted facts and to say so
  when the page lacks the answer. Replies show a best-effort `Source:` line.
- **Local-only:** answers run through `LanguageModel` (Gemini Nano). Session creation
  happens on the first question (it needs a user gesture); the one-time model download is
  shown as progress.
- **States:** loading, downloading (progress), unsupported-browser, error, empty
  (starter chips), answering (streaming).

## Develop

```bash
npm install
npm run build        # -> public/pdp-assistant.js  (IIFE, minified)
npm run watch        # rebuild on change
npm run serve        # static server at http://localhost:5050 (test/pdp.html)
```

Open <http://localhost:5050/>, click **Inject assistant bundle**, then in the console run
`__pdpNano.product` to inspect the extracted facts (works without Nano).

## Deploy (Vercel)

`vercel.json` sets `buildCommand` + `outputDirectory: public` and CORS headers for the
bundle. Deploy, then use the snippet from [SNIPPET.md](SNIPPET.md) with your host.

## Run on the Koctas PDP

See [SNIPPET.md](SNIPPET.md). Pick the loading snippet that the page's CSP allows.

## Requirements (local AI)

Desktop Chrome 138+ (Canary/Dev or Origin Trial) with:

- `chrome://flags/#prompt-api-for-gemini-nano`
- `chrome://flags/#optimization-guide-on-device-model`

~22 GB free disk and a supported GPU/CPU for the one-time Nano download.
