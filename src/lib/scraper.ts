// Page fetcher and verbatim quote extractor.
// Fetches HTML pages, strips noise, and extracts paragraphs and quote-like text.

import * as cheerio from 'cheerio';
import { extractDomain } from './searxng';

export { extractDomain };

export interface PageExtract {
  url: string;
  title: string;
  domain: string;
  paragraphs: string[];
  verbatimQuotes: string[];
}

export async function fetchAndExtractPage(
  url: string,
  fallbackTitle: string
): Promise<PageExtract> {
  const domain = extractDomain(url);
  const empty: PageExtract = {
    url,
    title: fallbackTitle,
    domain,
    paragraphs: [],
    verbatimQuotes: [],
  };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
    });

    clearTimeout(timeout);
    if (!res.ok) return empty;

    const html = await res.text();
    const $ = cheerio.load(html);

    // Remove noisy elements
    $(
      'script, style, nav, footer, header, iframe, noscript, svg, .ad, .banner, [aria-hidden="true"]'
    ).remove();

    const title =
      $('h1').first().text().trim() ||
      $('title').text().trim() ||
      fallbackTitle;

    const paragraphs: string[] = [];
    const verbatimQuotes: string[] = [];

    $('article p, main p, blockquote, p').each((_, el) => {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text.length >= 40 && text.length <= 1000) {
        paragraphs.push(text);

        if (
          text.includes('"') ||
          text.includes('\u201c') ||
          /\b(said|stated|told|recalled|according to)\b/i.test(text)
        ) {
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
  } catch {
    return empty;
  }
}
