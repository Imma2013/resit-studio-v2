// Optional SearXNG fallback search provider.
// Only used when SEARXNG_URL is configured and DDG returns fewer than 3 results.

export interface SearchResult {
  title: string;
  url: string;
  content: string;
  engine: string;
}

export async function searchSearxng(
  query: string,
  baseUrl?: string
): Promise<SearchResult[]> {
  if (!baseUrl) return [];

  const url = new URL('/search', baseUrl);
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'json');
  url.searchParams.set('categories', 'general');
  url.searchParams.set('language', 'en');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];

    const data = await res.json();
    return Array.isArray(data.results)
      ? data.results
          .slice(0, 8)
          .filter((r: any) => r.url)
          .map((r: any) => ({
            title: r.title || 'Untitled',
            url: r.url,
            content: r.content || r.snippet || '',
            engine: r.engine || 'searxng',
          }))
      : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export function extractDomain(urlStr: string): string {
  try {
    return new URL(urlStr).hostname.replace(/^www\./, '');
  } catch {
    return urlStr;
  }
}
