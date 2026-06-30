// Entry point. Pasted (as a built bundle) into the console on a product page.
// Wires extraction -> grounding prompt -> local Nano session -> chat UI.

import { extractProduct } from "./extractor.js";
import { buildSystemPrompt, STARTER_QUESTIONS } from "./prompt.js";
import { isSupported, getAvailability, NanoSession } from "./nano.js";
import { AssistantUI } from "./ui.js";

async function boot() {
  const product = extractProduct();
  const systemPrompt = buildSystemPrompt(product.text);
  const session = new NanoSession();
  let blocked = false; // true when local AI can't run at all

  // Expose for debugging / the demo video — set BEFORE building the UI so it's
  // always available even if UI construction throws.
  window.__pdpNano = { product, session, reextract: () => extractProduct() };
  console.log("[pdp-nano] booted. Extracted facts:", product.facts, "\nInspect with: __pdpNano.product");

  const ui = new AssistantUI({
    product,
    siteIcon: getFavicon(),
    launcherLabel: launcherLabel(),
    starters: STARTER_QUESTIONS,
    onSubmit: (question) => handleAsk(question),
  });
  window.__pdpNano.ui = ui;

  ui.open();

  // Decide the initial state from the model's availability.
  ui.showLoading("Reading the product page…");
  const availability = await getAvailability();

  if (!isSupported() || availability === "unavailable") {
    blocked = true;
    ui.showUnsupported(
      isSupported()
        ? "Gemini Nano isn't available on this device yet (it may still be downloading, or the hardware/OS isn't supported)."
        : "This browser doesn't expose the local Prompt API (window LanguageModel).",
    );
    return;
  }

  if (!product.text) {
    ui.showEmpty("Bu sayfadan yapılandırılmış ürün bilgisi okuyamadım; yalnızca başlıktan yanıtlayabilirim. Yine de sorabilirsin.");
  } else {
    ui.showEmpty();
  }

  async function handleAsk(question) {
    if (blocked) return;
    ui.addUserMessage(question);
    const out = ui.startAssistantMessage();

    try {
      if (!session.ready) {
        const a = await getAvailability();
        if (a === "downloadable" || a === "downloading") out.status("Preparing local AI…");
      }

      await session.ensure({
        systemPrompt,
        onDownloadProgress: (pct) => out.status(`Downloading Gemini Nano… ${pct}%`),
      });

      let received = false;
      for await (const delta of session.ask(question)) {
        out.append(delta);
        received = true;
      }
      if (!received) out.append("I couldn't generate an answer. Please try rephrasing.");
      out.done(matchSources(product.facts, out._text));
    } catch (err) {
      console.error("[pdp-nano] ask failed", err);
      out.fail(friendlyError(err));
    }
  }
}

/**
 * Best-effort attribution: which extracted facts plausibly informed the answer.
 * We can't see the model's internals, so we match fact values against the reply.
 */
function matchSources(facts, answer) {
  if (!facts || !answer) return [];
  const lower = answer.toLowerCase();
  const labels = new Set();
  for (const f of facts) {
    const tokens = String(f.value)
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((t) => t.length >= 4);
    if (tokens.some((t) => lower.includes(t))) labels.add(f.label);
  }
  return [...labels].slice(0, 5);
}

/** Best favicon URL for the launcher / header icon. */
function getFavicon() {
  const links = [...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="shortcut icon"]')];
  // Prefer the highest-resolution declared icon.
  links.sort((a, b) => (parseInt(b.sizes) || 0) - (parseInt(a.sizes) || 0));
  if (links[0] && links[0].href) return links[0].href;
  return location.origin + "/favicon.ico";
}

/** "<Site>'a sor" label from the hostname, e.g. koctas.com.tr -> "Koçtaş'a sor". */
function launcherLabel() {
  const host = location.hostname.replace(/^www\./, "");
  if (/koctas/i.test(host)) return "Koçtaş'a sor";
  const name = host.split(".")[0] || "Mağaza";
  const pretty = name.charAt(0).toUpperCase() + name.slice(1);
  return `${pretty}'a sor`;
}

function friendlyError(err) {
  const name = err && err.name;
  if (name === "QuotaExceededError") {
    return "This page has more detail than the local model can hold at once. Try a shorter, more specific question.";
  }
  if (name === "NotSupportedError" || /not available/i.test(String(err && err.message))) {
    return "Local AI became unavailable. Check that Gemini Nano is enabled in chrome://flags and try again.";
  }
  return "Something went wrong while answering locally. Please try again.";
}

// Surface any boot failure clearly in the console (e.g. CSP/DOM surprises on a
// real site) so it never fails silently.
function safeBoot() {
  Promise.resolve()
    .then(boot)
    .catch((e) => console.error("[pdp-nano] boot failed:", e));
}

// Run once the DOM is ready (the page is already loaded when pasted, but guard anyway).
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", safeBoot, { once: true });
} else {
  safeBoot();
}
