// Grounding prompt construction for the PDP assistant.
// The model must answer ONLY from the extracted product facts and must say so
// when the page does not contain the answer. Answer language mirrors the question.

const SYSTEM = [
  "You are a shopping assistant embedded on a single product page of an online store.",
  "Answer ONLY using the PRODUCT FACTS provided below.",
  "Do not invent specifications, measurements, materials, or features that are not in the facts.",
  "If the facts do not contain the answer, say clearly that the page does not provide this information",
  "and suggest what the shopper could check (e.g. the seller, Q&A, or product manual).",
  "Reply in the SAME language as the user's question (Turkish question -> Turkish answer, English -> English).",
  "Be concise and concrete. When useful, you may make a light, clearly-hedged inference from the facts",
  "(e.g. a 3-seat sofa-bed in the 'living room' category is suitable for a living room),",
  "but never present an inference as a confirmed spec.",
].join(" ");

/**
 * Build the system prompt that seeds the Nano session with product context.
 * @param {string} factsText compact "field: value" block from the extractor
 */
export function buildSystemPrompt(factsText) {
  return (
    SYSTEM +
    "\n\n=== PRODUCT FACTS (the only source of truth) ===\n" +
    (factsText && factsText.trim() ? factsText.trim() : "(no product facts could be extracted from this page)") +
    "\n=== END PRODUCT FACTS ==="
  );
}

// Suggested starter questions surfaced in the empty state (Turkish-first store).
export const STARTER_QUESTIONS = [
  "Bu ürün hangi renk?",
  "Saklama alanı var mı?",
  "Kaç kişilik?",
  "Oturma odası için uygun mu?",
  "Almadan önce neyi kontrol etmeliyim?",
];
