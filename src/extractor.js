// PDP fact extraction. Runs against the LIVE rendered DOM (the bundle is pasted
// into the console after the page has hydrated), so client-rendered content is
// available here even though it is absent from the raw server HTML.
//
// Priority: JSON-LD (Product schema) -> framework state (__NEXT_DATA__) ->
// DOM selectors / meta tags. Everything is best-effort and defensive: a missing
// source is skipped, never thrown.

const MAX_VALUE_LEN = 280;
const MAX_FACTS_CHARS = 5000; // keep inside Nano's context window, room for reviews/policies

function clean(str) {
  if (str == null) return "";
  return String(str).replace(/\s+/g, " ").trim();
}

function truncate(str, n = MAX_VALUE_LEN) {
  const s = clean(str);
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
}

/** Add a fact if it has a usable value and isn't a duplicate label. */
function push(facts, label, value, source) {
  const v = truncate(value);
  if (!v) return;
  if (facts.some((f) => f.label.toLowerCase() === label.toLowerCase())) return;
  facts.push({ label, value: v, source });
}

// ---------- JSON-LD ----------

function parseJsonLd() {
  const products = [];
  const breadcrumbs = [];
  const hasType = (item, t) => {
    const type = item["@type"];
    return Array.isArray(type) ? type.includes(t) : type === t;
  };
  const nodes = document.querySelectorAll('script[type="application/ld+json"]');
  nodes.forEach((node) => {
    let data;
    try {
      data = JSON.parse(node.textContent);
    } catch {
      return;
    }
    const queue = Array.isArray(data) ? [...data] : [data];
    while (queue.length) {
      const item = queue.shift();
      if (!item || typeof item !== "object") continue;
      if (Array.isArray(item["@graph"])) queue.push(...item["@graph"]);
      if (hasType(item, "Product")) products.push(item);
      if (hasType(item, "BreadcrumbList")) breadcrumbs.push(item);
    }
  });
  return { products, breadcrumbs };
}

/** Build a clean "A > B > C" trail from a JSON-LD BreadcrumbList. */
function breadcrumbToCategory(list) {
  const items = list && list.itemListElement;
  if (!Array.isArray(items)) return "";
  const names = items
    .slice()
    .sort((a, b) => (a.position || 0) - (b.position || 0))
    .map((li) => clean(li && (li.name || (li.item && li.item.name))))
    .filter(Boolean);
  return [...new Set(names)].join(" > ");
}

function factsFromJsonLd(product, facts) {
  push(facts, "Name", product.name, "JSON-LD");
  push(facts, "Brand", product.brand && (product.brand.name || product.brand), "JSON-LD");
  push(facts, "Color", product.color, "JSON-LD");
  push(facts, "Material", product.material, "JSON-LD");
  push(facts, "SKU", product.sku || product.mpn, "JSON-LD");
  push(facts, "Description", product.description, "JSON-LD");

  const offers = Array.isArray(product.offers) ? product.offers[0] : product.offers;
  if (offers && typeof offers === "object") {
    const price = offers.price || (offers.priceSpecification && offers.priceSpecification.price);
    const cur = offers.priceCurrency || (offers.priceSpecification && offers.priceSpecification.priceCurrency) || "";
    if (price) push(facts, "Price", clean(price) + (cur ? " " + cur : ""), "JSON-LD");
    if (offers.availability) push(facts, "Availability", String(offers.availability).split("/").pop(), "JSON-LD");
  }

  const rating = product.aggregateRating;
  if (rating && rating.ratingValue) {
    push(
      facts,
      "Rating",
      `${rating.ratingValue}${rating.reviewCount ? " (" + rating.reviewCount + " reviews)" : ""}`,
      "JSON-LD",
    );
  }

  // Review snippets (when the schema embeds them).
  const reviews = Array.isArray(product.review) ? product.review : product.review ? [product.review] : [];
  reviews.slice(0, 3).forEach((r, i) => {
    if (!r) return;
    const body = clean(r.reviewBody || r.description);
    if (!body) return;
    const stars = r.reviewRating && (r.reviewRating.ratingValue || r.reviewRating);
    push(facts, `Yorum ${i + 1}`, (stars ? `★${stars} – ` : "") + body, "JSON-LD");
  });

  const props = product.additionalProperty;
  if (Array.isArray(props)) {
    props.forEach((p) => p && p.name && push(facts, clean(p.name), p.value, "JSON-LD"));
  }
}

// ---------- Framework state (__NEXT_DATA__ etc.) ----------

function deepFindProduct(obj, depth = 0) {
  if (!obj || typeof obj !== "object" || depth > 8) return null;
  // Heuristic: an object that looks like a product carries a name + (price|sku|color).
  const keys = Object.keys(obj);
  const hasName = "name" in obj || "title" in obj || "displayName" in obj;
  const hasPriceish = keys.some((k) => /price|sku|code|color|colour/i.test(k));
  if (hasName && hasPriceish) return obj;
  for (const k of keys) {
    const found = deepFindProduct(obj[k], depth + 1);
    if (found) return found;
  }
  return null;
}

function factsFromFrameworkState(facts) {
  const el = document.getElementById("__NEXT_DATA__");
  if (!el) return;
  let data;
  try {
    data = JSON.parse(el.textContent);
  } catch {
    return;
  }
  const p = deepFindProduct(data);
  if (!p) return;
  push(facts, "Name", p.name || p.title || p.displayName, "page-data");
  push(facts, "Color", p.color || p.colour, "page-data");
  const price = p.price && (p.price.value || p.price.amount || p.price.formattedValue || p.price);
  push(facts, "Price", price, "page-data");
  push(facts, "SKU", p.sku || p.code, "page-data");
  push(facts, "Description", p.description || p.summary, "page-data");
}

// ---------- DOM / meta fallback ----------

function firstText(selectors) {
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    const t = el && clean(el.textContent);
    if (t) return t;
  }
  return "";
}

function factsFromDom(facts) {
  push(
    facts,
    "Name",
    firstText(["h1", '[class*="product" i][class*="title" i]', '[class*="product" i][class*="name" i]']),
    "DOM",
  );

  // Breadcrumb -> category context (e.g. "Salon ve Oturma Odası"). Prefer a real
  // breadcrumb landmark; mega-menus also match [class*=breadcrumb], so guard
  // against absurdly long trails (those are navigation, not a product path).
  const crumbContainer = document.querySelector(
    'nav[aria-label*="breadcrumb" i], ol[itemtype*="BreadcrumbList"], [class*="breadcrumb" i]',
  );
  if (crumbContainer) {
    const crumbs = [];
    crumbContainer.querySelectorAll("a, li, span").forEach((el) => {
      // Only leaf nodes (no nested links) to avoid duplicating wrappers.
      if (el.querySelector("a")) return;
      const t = clean(el.textContent);
      if (t && t.length < 40 && !crumbs.includes(t)) crumbs.push(t);
    });
    if (crumbs.length && crumbs.length <= 8) push(facts, "Category", crumbs.join(" > "), "DOM");
  }

  // Price — try common money patterns from likely containers.
  const priceText = firstText(['[class*="price" i]', '[data-test*="price" i]', '[itemprop="price"]']);
  const priceMatch = priceText.match(/[\d.]+[.,]?\d*\s*(TL|₺|TRY)/i);
  if (priceMatch) push(facts, "Price", priceMatch[0], "DOM");

  // Open Graph fallbacks.
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) push(facts, "Name", ogTitle.content, "meta");
  const ogDesc = document.querySelector('meta[property="og:description"], meta[name="description"]');
  if (ogDesc) push(facts, "Description", ogDesc.content, "meta");

  // Spec tables (table rows / definition lists) — capture key/value pairs.
  let specCount = 0;
  document.querySelectorAll("table tr").forEach((tr) => {
    if (specCount >= 25) return;
    const cells = tr.querySelectorAll("th, td");
    if (cells.length >= 2) {
      const k = clean(cells[0].textContent);
      const v = clean(cells[1].textContent);
      if (k && v && k.length < 50) {
        push(facts, k, v, "spec-table");
        specCount++;
      }
    }
  });
  document.querySelectorAll("dl").forEach((dl) => {
    const dts = dl.querySelectorAll("dt");
    const dds = dl.querySelectorAll("dd");
    dts.forEach((dt, i) => {
      if (specCount >= 25 || !dds[i]) return;
      const k = clean(dt.textContent);
      const v = clean(dds[i].textContent);
      if (k && v) {
        push(facts, k, v, "spec-list");
        specCount++;
      }
    });
  });
}

// ---------- Reviews / Q&A / policies (best-effort, visible DOM only) ----------

// These sections are often lazy-loaded behind tabs; we can only read what is in
// the rendered DOM at extraction time. innerText skips display:none content, so
// collapsed tabs are naturally ignored rather than scraped as noise.

function visibleLines() {
  const text = (document.body && document.body.innerText) || "";
  return text
    .split(/\n+/)
    .map((l) => clean(l))
    .filter((l) => l.length >= 8 && l.length <= 160);
}

function factsFromPolicyText(facts, lines) {
  // Installment: a line mentioning "taksit", ideally with a count or amount.
  const taksit =
    lines.find((l) => /taksit/i.test(l) && /\d/.test(l)) || lines.find((l) => /taksit/i.test(l));
  if (taksit) push(facts, "Taksit", taksit, "page-text");

  // Return policy: "iade" with a day count / "ücretsiz" / "kolay iade".
  const iade = lines.find((l) => /iade/i.test(l) && /(gün|ücretsiz|kolay|koşul|içinde)/i.test(l));
  if (iade) push(facts, "İade", iade, "page-text");

  // Shipping: "kargo"/"teslimat" with a delivery hint.
  const kargo = lines.find(
    (l) => /(kargo|teslimat)/i.test(l) && /(ücretsiz|gün|aynı gün|saat|teslim)/i.test(l),
  );
  if (kargo) push(facts, "Kargo/Teslimat", kargo, "page-text");
}

function factsFromReviewsDom(facts) {
  // Only add DOM reviews if JSON-LD didn't already supply any.
  if (facts.some((f) => /^Yorum /.test(f.label))) return;
  const seen = new Set();
  let n = 0;
  document
    .querySelectorAll(
      '[itemprop="review"] [itemprop="reviewBody"], [class*="review" i] [class*="text" i], [class*="review" i] [class*="comment" i], [class*="comment" i] p',
    )
    .forEach((el) => {
      if (n >= 3) return;
      const body = truncate(clean(el.textContent), 160);
      if (body.length < 15 || seen.has(body)) return;
      seen.add(body);
      n++;
      push(facts, `Yorum ${n}`, body, "DOM");
    });
}

function factsFromQaDom(facts) {
  const questions = document.querySelectorAll('[class*="question" i], [itemprop="question"]');
  let n = 0;
  questions.forEach((q) => {
    if (n >= 3) return;
    const qText = truncate(clean(q.textContent), 100);
    if (!qText || !/\?/.test(qText)) return;
    // Find a sibling/related answer.
    const aEl =
      q.nextElementSibling && /answer|cevap/i.test(q.nextElementSibling.className)
        ? q.nextElementSibling
        : q.parentElement && q.parentElement.querySelector('[class*="answer" i], [itemprop="acceptedAnswer"]');
    const aText = aEl ? truncate(clean(aEl.textContent), 140) : "";
    if (!aText) return;
    n++;
    push(facts, `Soru-Cevap ${n}`, `S: ${qText} C: ${aText}`, "DOM");
  });
}

// ---------- Image ----------

/** Normalise a JSON-LD image value (string | string[] | {url}) to a URL. */
function pickJsonLdImage(img) {
  if (!img) return "";
  if (typeof img === "string") return img;
  if (Array.isArray(img)) return pickJsonLdImage(img[0]);
  if (typeof img === "object") return img.url || img.contentUrl || "";
  return "";
}

/** Largest plausible product image from the DOM as a last resort. */
function largestDomImage() {
  let best = null;
  let bestArea = 0;
  document.querySelectorAll("img").forEach((img) => {
    const w = img.naturalWidth || img.width || 0;
    const h = img.naturalHeight || img.height || 0;
    const area = w * h;
    // Ignore tiny icons/sprites; prefer big, on-screen images.
    if (w < 150 || h < 150 || area <= bestArea) return;
    if (!img.src || img.src.startsWith("data:")) return;
    best = img.src;
    bestArea = area;
  });
  return best || "";
}

function getImage(products) {
  for (const p of products) {
    const u = pickJsonLdImage(p.image);
    if (u) return u;
  }
  const og = document.querySelector('meta[property="og:image"], meta[name="twitter:image"]');
  if (og && og.content) return og.content;
  const link = document.querySelector('link[rel="image_src"]');
  if (link && link.href) return link.href;
  return largestDomImage();
}

// ---------- Public API ----------

/**
 * Extract product facts from the current page.
 * @returns {{ facts, text, title, image, url, price, rating, brand }}
 */
export function extractProduct() {
  const facts = [];
  let image = "";

  try {
    const { products, breadcrumbs } = parseJsonLd();
    products.forEach((p) => factsFromJsonLd(p, facts));
    image = getImage(products);
    // Clean breadcrumb wins over the DOM scrape (push() is first-write).
    for (const bc of breadcrumbs) {
      const cat = breadcrumbToCategory(bc);
      if (cat) {
        push(facts, "Category", cat, "JSON-LD");
        break;
      }
    }
  } catch (e) {
    console.warn("[pdp-nano] JSON-LD extraction failed", e);
  }
  try {
    factsFromFrameworkState(facts);
  } catch (e) {
    console.warn("[pdp-nano] framework-state extraction failed", e);
  }
  try {
    factsFromDom(facts);
  } catch (e) {
    console.warn("[pdp-nano] DOM extraction failed", e);
  }
  try {
    const lines = visibleLines();
    factsFromPolicyText(facts, lines);
    factsFromReviewsDom(facts);
    factsFromQaDom(facts);
  } catch (e) {
    console.warn("[pdp-nano] reviews/policy extraction failed", e);
  }

  // Build a compact "field: value" block, capped to fit the context window.
  let text = "";
  for (const f of facts) {
    const line = `${f.label}: ${f.value}\n`;
    if (text.length + line.length > MAX_FACTS_CHARS) break;
    text += line;
  }

  const val = (label) => {
    const f = facts.find((x) => x.label === label);
    return f ? f.value : "";
  };

  return {
    facts,
    text: text.trim(),
    title: val("Name") || document.title,
    image,
    url: location.href,
    price: val("Price"),
    rating: val("Rating"),
    brand: val("Brand"),
  };
}
