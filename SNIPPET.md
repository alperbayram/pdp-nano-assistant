# Console snippets

Replace `pdp-nano-assistant.vercel.app` with your deployed Vercel host (e.g. `pdp-nano-assistant.vercel.app`).
Paste **one** of these into the Chrome DevTools Console while on the Koctas PDP.

Which one to ship is decided by the target page's Content-Security-Policy — test on the
real Koctas page and submit the one that works there (see order of preference below).

---

## 1) Primary — inject a `<script>` tag (cleanest)

Works when the page's CSP `script-src` allows your host (or has no CSP).

```js
(()=>{const s=document.createElement('script');s.src='https://pdp-nano-assistant.vercel.app/pdp-assistant.js?v='+Date.now();s.onerror=()=>console.warn('[pdp-nano] script blocked — try the fetch() snippet');document.head.appendChild(s);})();
```

## 2) Fallback — `fetch()` + eval (when script-src is strict)

Works when `connect-src` allows your host. Runs the code in the page context.

```js
fetch('https://pdp-nano-assistant.vercel.app/pdp-assistant.js').then(r=>r.text()).then(c=>(0,eval)(c)).catch(e=>console.warn('[pdp-nano] fetch blocked',e));
```

## 3) Last resort — self-contained paste (CSP-proof)

If both `script-src` and `connect-src` block external loading, paste the **entire
contents of `public/pdp-assistant.js`** directly into the console. The bundle is still
hosted on Vercel (deliverable requirement); this is just the same code inlined so the
demo never blocks on CSP.

```js
// <paste the full minified contents of public/pdp-assistant.js here>
```

---

### Notes
- The assistant opens automatically. If pasted twice, the previous instance is replaced.
- Creating the Nano session needs a user gesture, so the model download starts on your
  first question (you'll see a progress state), not on paste.
- Everything runs locally: no product content is sent to any cloud LLM.
