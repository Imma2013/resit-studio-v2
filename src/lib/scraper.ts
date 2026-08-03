import * as cheerio from 'cheerio';

export interface ExtractedPageContent {
  url: string;
  title: string;
  domain: string;
  paragraphs: string[];
  verbatimQuotes: string[];
}

export async function fetchAndExtractPage(url: string, fallbackTitle: string): Promise<ExtractedPageContent> {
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

    // Remove noise elements
    $('script, style, nav, footer, header, iframe, noscript, svg, .ad, .banner').remove();

    const title = $('h1').first().text().trim() || $('title').text().trim() || fallbackTitle;
    const paragraphs: string[] = [];
    const verbatimQuotes: string[] = [];

    // Extract text from paragraph tags and blockquotes
    $('p, blockquote, article p').each((_, el) => {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text.length >= 40 && text.length <= 1000) {
        paragraphs.push(text);

        // Check if paragraph contains direct quote marks or key statements
        if (text.includes('"') || text.includes('“') || text.includes('\'') || text.includes('said') || text.includes('stated')) {
          verbatimQuotes.push(text);
        }
      }
    });

    return {
      url,
      title,
      domain,
      paragraphs: paragraphs.slice(0, 15),
      verbatimQuotes: verbatimQuotes.slice(0, 10),
    };
  } catch (err) {
    return { url, title: fallbackTitle, domain, paragraphs: [], verbatimQuotes: [] };
  }
}

export function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
