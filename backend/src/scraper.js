const cheerio = require('cheerio');
const { extractDomain } = require('./searxng');

async function fetchAndExtractPage(url, fallbackTitle) {
  const domain = extractDomain(url);
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
      },
    });

    clearTimeout(timeout);

    if (!res.ok) {
      return { url, title: fallbackTitle, domain, paragraphs: [], verbatimQuotes: [] };
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    $('script, style, nav, footer, header, iframe, noscript, svg, .ad, .banner, [aria-hidden="true"]').remove();

    const title = $('h1').first().text().trim() || $('title').text().trim() || fallbackTitle;
    const paragraphs = [];
    const verbatimQuotes = [];

    $('article p, main p, blockquote, p').each((_, el) => {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text.length >= 40 && text.length <= 1000) {
        paragraphs.push(text);

        if (text.includes('"') || text.includes('“') || /\b(said|stated|told|recalled|according to)\b/i.test(text)) {
          verbatimQuotes.push(text);
        }
      }
    });

    return {
      url,
      title,
      domain,
      paragraphs: [...new Set(paragraphs)].slice(0, 20),
      verbatimQuotes: [...new Set(verbatimQuotes)].slice(0, 10),
    };
  } catch (err) {
    return { url, title: fallbackTitle, domain, paragraphs: [], verbatimQuotes: [] };
  }
}

function rankAndFilterQuotes(query, rawItems) {
  const queryTerms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  const ranked = [];

  for (const item of rawItems) {
    const text = item.text.trim();
    if (!text || text.length < 30) continue;

    let score = 35;

    if (/\d+/.test(text)) score += 10;
    if (/[A-Z][a-z]+ [A-Z][a-z]+/.test(text)) score += 10;
    if (text.includes('"') || text.includes('“')) score += 15;

    const lowerText = text.toLowerCase();
    let termMatches = 0;
    for (const term of queryTerms) {
      if (lowerText.includes(term)) termMatches++;
    }
    score += Math.min(25, termMatches * 8);

    if (/cookie|privacy policy|subscribe|all rights reserved|sign up|newsletter/i.test(text)) {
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

  const seen = new Set();
  return ranked
    .sort((a, b) => b.qualityScore - a.qualityScore)
    .filter(item => {
      const key = item.verbatimQuote.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8);
}

module.exports = { fetchAndExtractPage, rankAndFilterQuotes };
