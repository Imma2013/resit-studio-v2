const cheerio = require('cheerio');

async function searchSearxng(query, customUrl) {
  if (!customUrl) {
    throw new Error('SEARXNG_URL is not configured. Point it at Quill\'s private SearXNG service.');
  }

  const url = new URL('/search', customUrl);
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
    if (!res.ok) throw new Error(`SearXNG returned ${res.status}`);

    const data = await res.json();
    return Array.isArray(data.results)
      ? data.results.slice(0, 8).filter(result => result.url).map(result => ({
          title: result.title || 'Untitled',
          url: result.url,
          content: result.content || result.snippet || '',
          engine: result.engine,
          score: result.score,
          publishedDate: result.published_date || result.publishedDate,
        }))
      : [];
  } finally {
    clearTimeout(timeout);
  }
}

function extractDomain(urlStr) {
  try {
    const parsed = new URL(urlStr);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return urlStr;
  }
}

module.exports = { searchSearxng, extractDomain };
