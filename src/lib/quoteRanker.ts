export interface RankedQuote {
  verbatimQuote: string;
  sourceUrl: string;
  authorOrPublisher: string;
  qualityScore: number;
}

export function rankAndFilterQuotes(
  query: string,
  rawItems: { url: string; domain: string; text: string }[]
): RankedQuote[] {
  const queryTerms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  const ranked: RankedQuote[] = [];

  for (const item of rawItems) {
    const text = item.text.trim();
    if (!text || text.length < 30) continue;

    let score = 50;

    // Factual density checks
    if (/\d+/.test(text)) score += 10; // Contains numbers/stats
    if (/[A-Z][a-z]+ [A-Z][a-z]+/.test(text)) score += 10; // Contains Proper Nouns / Names
    if (text.includes('"') || text.includes('“')) score += 15; // Direct speech quotes

    // Query relevance match
    const lowerText = text.toLowerCase();
    let termMatches = 0;
    for (const term of queryTerms) {
      if (lowerText.includes(term)) termMatches++;
    }
    score += Math.min(25, termMatches * 8);

    // Reject generic fluff
    if (/cookie|privacy policy|subscribe|all rights reserved|sign up|newsletter/i.test(text)) {
      score -= 40;
    }

    if (score >= 45) {
      ranked.push({
        verbatimQuote: text,
        sourceUrl: item.url,
        authorOrPublisher: item.domain,
        qualityScore: Math.min(100, score),
      });
    }
  }

  // Sort descending by quality score
  return ranked.sort((a, b) => b.qualityScore - a.qualityScore).slice(0, 8);
}
