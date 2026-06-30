// Lightweight chat widget rendered inside a Shadow DOM so the host page's CSS
// can never leak in (and ours never leaks out). Owns all visual states:
// loading, unsupported-browser, downloading (with progress), error, empty
// (starter chips), and answering (streaming). It is presentation-only: it asks
// the controller (main.js) to actually run the model.

const HOST_ID = "pdp-nano-assistant-root";
const CREDIT_URL = "https://alperbayram.com";

const STYLES = `
  :host { all: initial; }
  * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }

  /* Launcher: site icon + label pill, bottom-right. */
  .launcher {
    position: fixed; right: 20px; bottom: 20px; z-index: 2147483647;
    display: flex; align-items: center; gap: 9px; height: 54px; padding: 0 18px 0 9px;
    border: none; border-radius: 27px; cursor: pointer;
    background: #1f6f43; color: #fff; box-shadow: 0 6px 22px rgba(0,0,0,.28);
    transition: transform .15s ease;
  }
  .launcher:hover { transform: translateY(-2px); }
  .launcher img { width: 36px; height: 36px; border-radius: 50%; background: #fff; object-fit: contain; padding: 3px; flex: none; }
  .launcher .fallback { width: 36px; height: 36px; border-radius: 50%; background: #fff; color: #1f6f43; display: flex; align-items: center; justify-content: center; font-size: 18px; flex: none; }
  .launcher span { font-weight: 600; font-size: 15px; white-space: nowrap; }

  /* Panel: full-height right sidebar. */
  .panel {
    position: fixed; top: 0; right: 0; bottom: 0; z-index: 2147483647;
    width: 400px; max-width: 100vw; height: 100vh;
    display: none; flex-direction: column; overflow: hidden;
    background: #fff; color: #14181f; box-shadow: -12px 0 40px rgba(0,0,0,.22);
    border-left: 1px solid #e6e8ec;
    transform: translateX(8px); opacity: 0; transition: transform .2s ease, opacity .2s ease;
  }
  .panel.open { display: flex; transform: translateX(0); opacity: 1; }

  .header { padding: 14px 16px; background: #1f6f43; color: #fff; display: flex; align-items: center; gap: 9px; flex: none; }
  .header .ic { width: 26px; height: 26px; border-radius: 50%; background: #fff; object-fit: contain; padding: 2px; flex: none; }
  .header .title { font-weight: 600; font-size: 15px; flex: 1; line-height: 1.2; }
  .header button { background: transparent; border: none; color: #fff; cursor: pointer; font-size: 22px; line-height: 1; }

  /* Product context card. */
  .pcard { display: flex; gap: 12px; padding: 12px 16px; border-bottom: 1px solid #eef0f2; background: #fafbfc; flex: none; }
  .pcard .img { width: 64px; height: 64px; border-radius: 10px; object-fit: cover; background: #eef0f2; flex: none; }
  .pcard .info { min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 3px; }
  .pcard .ptitle { font-size: 13px; font-weight: 600; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .pcard .pmeta { display: flex; align-items: center; gap: 10px; font-size: 12.5px; }
  .pcard .price { color: #b00020; font-weight: 700; }
  .pcard .rating { color: #b8860b; }
  .pcard a.plink { font-size: 11px; color: #1f6f43; text-decoration: none; }

  .body { flex: 1; overflow-y: auto; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
  .msg { max-width: 86%; padding: 9px 12px; border-radius: 14px; font-size: 13.5px; line-height: 1.45; white-space: pre-wrap; word-wrap: break-word; }
  .msg.user { align-self: flex-end; background: #1f6f43; color: #fff; border-bottom-right-radius: 4px; }
  .msg.bot { align-self: flex-start; background: #f1f3f5; color: #14181f; border-bottom-left-radius: 4px; }
  .msg .src { margin-top: 6px; font-size: 11px; color: #6b7280; }
  .msg.bot.err { background: #fdecec; color: #8a1c1c; }
  .typing { display: inline-block; }
  .typing::after { content: "▋"; animation: blink 1s steps(2) infinite; }
  @keyframes blink { 0%,50% { opacity: 1; } 50.01%,100% { opacity: 0; } }

  .state { margin: auto; text-align: center; color: #4b5563; padding: 20px; font-size: 13px; }
  .state h4 { margin: 0 0 6px; color: #14181f; font-size: 15px; }
  .state code { background: #f1f3f5; padding: 1px 5px; border-radius: 4px; font-size: 12px; }
  .state ol { text-align: left; margin: 10px 0 0; padding-left: 18px; }
  .progress { height: 6px; background: #e6e8ec; border-radius: 99px; overflow: hidden; margin-top: 10px; }
  .progress > span { display: block; height: 100%; background: #1f6f43; width: 0%; transition: width .2s ease; }

  .chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 16px 8px; flex: none; }
  .chip { border: 1px solid #d6dae0; background: #fff; color: #1f6f43; border-radius: 99px; padding: 6px 11px; font-size: 12px; cursor: pointer; }
  .chip:hover { background: #f1f7f3; }

  .footer { border-top: 1px solid #eceef1; padding: 10px 12px; display: flex; gap: 8px; flex: none; }
  .footer input { flex: 1; border: 1px solid #d6dae0; border-radius: 10px; padding: 10px 12px; font-size: 13.5px; outline: none; }
  .footer input:focus { border-color: #1f6f43; }
  .footer button { border: none; background: #1f6f43; color: #fff; border-radius: 10px; padding: 0 15px; cursor: pointer; font-size: 15px; }
  .footer button:disabled { opacity: .5; cursor: default; }

  .credit { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 14px 10px; font-size: 11px; color: #9aa2ad; flex: none; }
  .credit a { color: #1f6f43; text-decoration: none; font-weight: 600; }
  .credit a:hover { text-decoration: underline; }
`;

export class AssistantUI {
  /**
   * @param {object} opts
   * @param {object} opts.product { title, image, price, rating, brand, url }
   * @param {string} opts.siteIcon favicon URL of the host page
   * @param {string} opts.launcherLabel e.g. "Koçtaşa sor"
   * @param {string[]} opts.starters starter questions
   * @param {(q:string)=>void} opts.onSubmit
   */
  constructor({ product, siteIcon, launcherLabel, starters, onSubmit }) {
    this.onSubmit = onSubmit;
    this.product = product || {};
    this.siteIcon = siteIcon || "";
    this.launcherLabel = launcherLabel || "Sor";
    this._build(starters || []);
  }

  _build(starters) {
    const existing = document.getElementById(HOST_ID);
    if (existing) existing.remove();

    this.host = document.createElement("div");
    this.host.id = HOST_ID;
    const root = this.host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = STYLES;
    root.appendChild(style);

    const p = this.product;
    const icon = this.siteIcon;
    const launcherIcon = icon
      ? `<img src="${escapeHtml(icon)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'fallback',textContent:'💬'}))" />`
      : `<span class="fallback">💬</span>`;

    root.innerHTML += `
      <button class="launcher" aria-label="${escapeHtml(this.launcherLabel)}">
        ${launcherIcon}<span>${escapeHtml(this.launcherLabel)}</span>
      </button>
      <section class="panel" role="dialog" aria-label="Product assistant">
        <div class="header">
          ${icon ? `<img class="ic" src="${escapeHtml(icon)}" alt="" onerror="this.style.display='none'" />` : ""}
          <div class="title">${escapeHtml(this.launcherLabel)}</div>
          <button class="close" aria-label="Kapat">×</button>
        </div>
        <div class="pcard">
          ${p.image ? `<img class="img" src="${escapeHtml(p.image)}" alt="" onerror="this.style.display='none'" />` : ""}
          <div class="info">
            <div class="ptitle">${escapeHtml(p.title || "")}</div>
            <div class="pmeta">
              ${p.price ? `<span class="price">${escapeHtml(p.price)}</span>` : ""}
              ${p.rating ? `<span class="rating">★ ${escapeHtml(shortRating(p.rating))}</span>` : ""}
            </div>
            ${p.url ? `<a class="plink" href="${escapeHtml(p.url)}" target="_blank" rel="noopener">Ürün sayfası ↗</a>` : ""}
          </div>
        </div>
        <div class="body"></div>
        <div class="chips"></div>
        <form class="footer">
          <input type="text" placeholder="Bu ürün hakkında sor…" autocomplete="off" />
          <button type="submit">➤</button>
        </form>
        <div class="credit">
          <span>🔒 Yanıtlar cihazında, Gemini Nano ile</span>
          <span>Powered by <a href="${CREDIT_URL}" target="_blank" rel="noopener">alperbayram.com</a></span>
        </div>
      </section>`;

    this.$ = (sel) => root.querySelector(sel);
    this.panel = this.$(".panel");
    this.body = this.$(".body");
    this.chips = this.$(".chips");
    this.form = this.$(".footer");
    this.input = this.$("input");
    this.sendBtn = this.$(".footer button");

    this.$(".launcher").addEventListener("click", () => this.toggle());
    this.$(".close").addEventListener("click", () => this.toggle(false));
    this.form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = this.input.value.trim();
      if (!q) return;
      this.input.value = "";
      this.onSubmit(q);
    });

    this._renderStarters(starters);
    document.body.appendChild(this.host);
  }

  _renderStarters(starters) {
    this.chips.innerHTML = "";
    starters.forEach((q) => {
      const chip = document.createElement("button");
      chip.className = "chip";
      chip.type = "button";
      chip.textContent = q;
      chip.addEventListener("click", () => this.onSubmit(q));
      this.chips.appendChild(chip);
    });
  }

  toggle(force) {
    const open = force == null ? !this.panel.classList.contains("open") : force;
    this.panel.classList.toggle("open", open);
    if (open) setTimeout(() => this.input.focus(), 50);
  }

  open() {
    this.toggle(true);
  }

  // ----- state rendering -----

  showEmpty(text) {
    this.body.innerHTML = `<div class="state">
      <h4>Merhaba! 👋</h4>
      ${text ? `<div>${escapeHtml(text)}</div>` : ""}
    </div>`;
    this._setInputEnabled(true);
    this.chips.style.display = "flex";
  }

  showLoading(text) {
    this.chips.style.display = "none";
    this.body.innerHTML = `<div class="state"><h4>Yükleniyor…</h4><div>${escapeHtml(text || "Ürün sayfası okunuyor")}</div></div>`;
    this._setInputEnabled(false);
  }

  showDownloading(pct) {
    this.chips.style.display = "none";
    this.body.innerHTML = `<div class="state">
      <h4>Yerel yapay zekâ hazırlanıyor…</h4>
      <div>Gemini Nano cihazına indiriliyor (tek seferlik). Açık tutabilirsin.</div>
      <div class="progress"><span style="width:${pct || 0}%"></span></div>
    </div>`;
    this._setInputEnabled(false);
  }

  updateDownloadProgress(pct) {
    const bar = this.$(".progress > span");
    if (bar) bar.style.width = (pct || 0) + "%";
  }

  showUnsupported(reason) {
    this.chips.style.display = "none";
    this._setInputEnabled(false);
    this.body.innerHTML = `<div class="state">
      <h4>Yerel yapay zekâ kullanılamıyor</h4>
      <div>${escapeHtml(reason || "Bu tarayıcı Gemini Nano'yu yerel olarak çalıştıramıyor.")}</div>
      <ol>
        <li>Masaüstü <b>Chrome 138+</b> kullan.</li>
        <li>Aç: <code>chrome://flags/#prompt-api-for-gemini-nano</code></li>
        <li>Aç: <code>chrome://flags/#optimization-guide-on-device-model</code> → <i>Enabled BypassPerfRequirement</i></li>
        <li>Chrome'u yeniden başlat ve sayfayı yenile.</li>
      </ol>
    </div>`;
  }

  // ----- conversation -----

  _ensureThread() {
    let thread = this.body.querySelector("[data-thread]");
    if (!thread) {
      this.body.innerHTML = "";
      thread = document.createElement("div");
      thread.setAttribute("data-thread", "");
      thread.style.display = "flex";
      thread.style.flexDirection = "column";
      thread.style.gap = "10px";
      this.body.appendChild(thread);
    }
    return thread;
  }

  addUserMessage(text) {
    this.chips.style.display = "none";
    const thread = this._ensureThread();
    const el = document.createElement("div");
    el.className = "msg user";
    el.textContent = text;
    thread.appendChild(el);
    this._scroll();
  }

  startAssistantMessage() {
    const thread = this._ensureThread();
    const el = document.createElement("div");
    el.className = "msg bot";
    const span = document.createElement("span");
    span.className = "typing";
    el.appendChild(span);
    thread.appendChild(el);
    this._setInputEnabled(false);
    this._scroll();

    const handle = {
      _text: "",
      status: (text) => {
        if (!handle._text) span.textContent = text;
      },
      append: (delta) => {
        handle._text += delta;
        span.textContent = handle._text;
        this._scroll();
      },
      done: (sources) => {
        span.className = "";
        span.textContent = handle._text;
        if (sources && sources.length) {
          const src = document.createElement("div");
          src.className = "src";
          src.textContent = "Kaynak: " + sources.join(", ");
          el.appendChild(src);
        }
        this._setInputEnabled(true);
        this._scroll();
      },
      fail: (msg) => {
        el.classList.add("err");
        span.className = "";
        span.textContent = msg || "Bir şeyler ters gitti. Lütfen tekrar dene.";
        this._setInputEnabled(true);
        this._scroll();
      },
    };
    return handle;
  }

  _setInputEnabled(on) {
    this.input.disabled = !on;
    this.sendBtn.disabled = !on;
  }

  _scroll() {
    this.body.scrollTop = this.body.scrollHeight;
  }
}

// ----- helpers -----

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** "3.4166 (6 reviews)" -> "3.4 (6)" */
function shortRating(r) {
  const s = String(r);
  const num = s.match(/[\d]+([.,][\d]+)?/);
  const count = s.match(/\((\d+)/);
  const val = num ? Number(num[0].replace(",", ".")).toFixed(1) : s;
  return count ? `${val} (${count[1]})` : val;
}
