// Evidence ranking engine.
// Scores extracted text for relevance, factual density, and quote signals.

export interface RawItem {
  url: string;
  domain: string;
  text: string;
}

export interface RankedQuote {
  id: string;
  verbatimQuote: string;
  sourceUrl: string;
  authorOrPublisher: string;
  qualityScore: number;
}

export function rankAndFilterQuotes(
  query: string,
  rawItems: RawItem[]
): RankedQuote[] {
  const queryTerms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 2);
  const ranked: Omit<RankedQuote, 'id'>[] = [];

  for (const item of rawItems) {
    const text = item.text.trim();
    if (!text || text.length < 30) continue;

    let score = 35;

    // Numeric content bonus
    if (/\d+/.test(text)) score += 10;

    // Named entity bonus (capitalized two-word patterns)
    if (/[A-Z][a-z]+ [A-Z][a-z]+/.test(text)) score += 10;

    // Quotation signal bonus
    if (text.includes('"') || text.includes('\u201c')) score += 15;

    // Query term relevance
    const lowerText = text.toLowerCase();
    let termMatches = 0;
    for (const term of queryTerms) {
      if (lowerText.includes(term)) termMatches++;
    }
    score += Math.min(25, termMatches * 8);

    // Boilerplate penalty
    if (
      /cookie|privacy policy|subscribe|all rights reserved|sign up|newsletter/i.test(
        text
      )
    ) {
      score -= 40;
    }

    if (score >= 50) {
      ranked.push({
        verbatimQuote: text,
        sourceUrl: item.url,
        authorOrPublisher: item.domain,
        qualityScore: Math.min(100, score),
      });
    }
  }

  const seen = new Set<string>();
  return ranked
    .sort((a, b) => b.qualityScore - a.qualityScore)
    .filter((item) => {
      const key = item.verbatimQuote.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8)
    .map((q, i) => ({ ...q, id: `Q${i + 1}` }));
}
