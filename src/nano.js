// Thin wrapper around Chrome's built-in Prompt API (local Gemini Nano).
// No cloud model is ever contacted for answers — everything here is on-device.
//
// API surface (Chrome 138+): global `LanguageModel` with
//   LanguageModel.availability()  -> 'available' | 'downloadable' | 'downloading' | 'unavailable'
//   LanguageModel.create({ initialPrompts, monitor, signal })
//   session.prompt(text) / session.promptStreaming(text)
// Note: create() requires a user gesture, so the session is built lazily on the
// first question rather than at load time.

// Older/experimental builds exposed the API under window.ai.languageModel and
// used 'after-download'/'no' status strings. Normalise both shapes.
function getModelApi() {
  if (typeof LanguageModel !== "undefined") return LanguageModel;
  if (typeof window !== "undefined" && window.ai && window.ai.languageModel) return window.ai.languageModel;
  return null;
}

function normalizeAvailability(raw) {
  switch (raw) {
    case "available":
    case "readily":
      return "available";
    case "downloadable":
    case "after-download":
      return "downloadable";
    case "downloading":
      return "downloading";
    default:
      return "unavailable";
  }
}

export function isSupported() {
  return getModelApi() != null;
}

/** @returns {Promise<'available'|'downloadable'|'downloading'|'unavailable'>} */
export async function getAvailability() {
  const api = getModelApi();
  if (!api) return "unavailable";
  try {
    const raw = await api.availability();
    return normalizeAvailability(raw);
  } catch (e) {
    console.warn("[pdp-nano] availability() failed", e);
    return "unavailable";
  }
}

/**
 * Lazily create (or reuse) a Nano session seeded with the product system prompt.
 * Must be called from a user gesture (e.g. a click / submit handler).
 * @param {object} opts
 * @param {string} opts.systemPrompt
 * @param {(pct:number)=>void} [opts.onDownloadProgress] 0..100
 */
export class NanoSession {
  constructor() {
    this._session = null;
    this._systemPrompt = "";
  }

  get ready() {
    return this._session != null;
  }

  async ensure({ systemPrompt, onDownloadProgress }) {
    if (this._session && this._systemPrompt === systemPrompt) return this._session;
    // Rebuild if the grounding context changed.
    if (this._session) {
      try {
        this._session.destroy();
      } catch {}
      this._session = null;
    }

    const api = getModelApi();
    if (!api) throw new Error("LanguageModel API is not available in this browser.");

    this._systemPrompt = systemPrompt;
    this._session = await api.create({
      initialPrompts: [{ role: "system", content: systemPrompt }],
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => {
          // e.loaded is 0..1 in current Chrome.
          if (onDownloadProgress) onDownloadProgress(Math.round((e.loaded || 0) * 100));
        });
      },
    });
    return this._session;
  }

  /**
   * Stream an answer. Yields incremental text deltas.
   * @param {string} question
   * @param {{signal?: AbortSignal}} [opts]
   */
  async *ask(question, opts = {}) {
    if (!this._session) throw new Error("Session not initialised; call ensure() first.");
    const stream = this._session.promptStreaming(question, { signal: opts.signal });
    let prev = "";
    for await (const chunk of stream) {
      // Some Chrome versions stream cumulative text, others stream deltas.
      // Normalise to deltas so the UI can simply append.
      if (chunk.startsWith(prev)) {
        const delta = chunk.slice(prev.length);
        prev = chunk;
        if (delta) yield delta;
      } else {
        prev += chunk;
        yield chunk;
      }
    }
  }

  destroy() {
    if (this._session) {
      try {
        this._session.destroy();
      } catch {}
      this._session = null;
    }
  }
}
