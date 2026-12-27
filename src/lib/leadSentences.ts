/** Shorter than this, an opening sentence ("This atlas.") says too little alone. */
const MIN_LENGTH = 60;

/**
 * The opening of a blurb: whole sentences until there is enough to stand alone.
 * A sentence ends at `.`, `!` or `?` before a space and a capital, so version
 * numbers ("WCAG 2.2 AA") and domains ("forscorp.es is…") do not split.
 */
export function leadSentences(text: string, min = MIN_LENGTH): string {
  const sentences = text.split(/(?<=[.!?])\s+(?=[\p{Lu}¿¡])/u);
  let lead = "";
  for (const sentence of sentences) {
    lead = lead ? `${lead} ${sentence}` : sentence;
    if (lead.length >= min) break;
  }
  return lead;
}
