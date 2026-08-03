// Multi-method DuckDuckGo search provider.
// Method 1: Direct HTML scraping (html.duckduckgo.com) — free, no key
// Method 2: duck-duck-scrape npm library — more robust parsing fallback

import * as cheerio from 'cheerio';

export interface SearchResult {
  title: string;
  url: string;
  content: string;
  engine: string;
}

/**
 * Method 1: Direct HTML scrape of DuckDuckGo's lite HTML endpoint.
 * Free, no API key, no external service needed.
 */
export async function searchDuckDuckGoHtml(query: string): Promise<SearchResult[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch('https://html.duckduckgo.com/html/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
      body: new URLSearchParams({ q: query, kl: 'us-en' }).toString(),
      signal: controller.signal,
    });

    if (!res.ok) return [];
    const html = await res.text();
    const $ = cheerio.load(html);
    const results: SearchResult[] = [];

    $('.result__body').each((_, el) => {
      const titleEl = $(el).find('.result__a');
      const snippetEl = $(el).find('.result__snippet');
      const href = titleEl.attr('href') || '';

      // DDG encodes URLs as redirect links — extract the real destination
      let resultUrl = href;
      try {
        const parsed = new URL(href, 'https://duckduckgo.com');
        resultUrl = parsed.searchParams.get('uddg') || href;
      } catch {
        // keep raw href
      }

      if (resultUrl && resultUrl.startsWith('http')) {
        results.push({
          title: titleEl.text().trim() || 'Untitled',
          url: resultUrl,
          content: snippetEl.text().trim() || '',
          engine: 'duckduckgo-html',
        });
      }
    });

    return results.slice(0, 8);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Method 2: duck-duck-scrape npm library fallback.
 * More robust parsing, handles DDG response format changes better.
 */
export async function searchDuckDuckGoLib(query: string): Promise<SearchResult[]> {
  try {
    const ddg = await import('duck-duck-scrape');
    const searchResults = await ddg.search(query, { safeSearch: ddg.SafeSearchType.MODERATE });

    if (!searchResults?.results?.length) return [];

    return searchResults.results
      .slice(0, 8)
      .filter((r: any) => r.url)
      .map((r: any) => ({
        title: r.title || 'Untitled',
        url: r.url,
        content: r.description || '',
        engine: 'duckduckgo-lib',
      }));
  } catch (err) {
    console.warn('duck-duck-scrape fallback failed:', (err as Error).message);
    return [];
  }
}

/**
 * Combined DuckDuckGo search — tries HTML scrape first, falls back to library.
 */
export async function searchDuckDuckGo(query: string): Promise<SearchResult[]> {
  // Try direct HTML scrape first (fastest, most reliable)
  const htmlResults = await searchDuckDuckGoHtml(query);
  if (htmlResults.length >= 3) return htmlResults;

  // Fallback to duck-duck-scrape library
  const libResults = await searchDuckDuckGoLib(query);
  if (libResults.length > 0) {
    const seen = new Set(htmlResults.map(r => r.url));
    return [
      ...htmlResults,
      ...libResults.filter(r => !seen.has(r.url)),
    ].slice(0, 8);
  }

  return htmlResults;
}
