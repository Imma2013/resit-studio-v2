const cheerio = require('cheerio');

const PUBLIC_SEARXNG_INSTANCES = [
  'https://searx.be',
  'https://searxng.site',
  'https://searx.priv.at',
  'https://search.ononoki.org',
  'https://searx.space',
];

async function searchSearxng(query, customUrl) {
  const instances = customUrl 
    ? [customUrl, ...PUBLIC_SEARXNG_INSTANCES]
    : PUBLIC_SEARXNG_INSTANCES;

  for (const baseUrl of instances) {
    try {
      const url = new URL(`${baseUrl}/search`);
      url.searchParams.set('q', query);
      url.searchParams.set('format', 'json');
      url.searchParams.set('categories', 'general');
      url.searchParams.set('language', 'en');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(url.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent': 'QuillAISearch/1.0 (Mozilla/5.0 compatible)',
          'Accept': 'application/json',
        },
      });

      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        if (data.results && Array.isArray(data.results) && data.results.length > 0) {
          return data.results.slice(0, 8).map(r => ({
            title: r.title || 'Untitled',
            url: r.url,
            content: r.content || r.snippet || '',
            engine: r.engine,
            score: r.score,
            publishedDate: r.published_date || r.publishedDate,
          }));
        }
      }
    } catch (err) {
      console.warn(`SearXNG instance failed (${baseUrl}):`, err.message);
    }
  }

  return await searchDuckDuckGoFallback(query);
}

async function searchDuckDuckGoFallback(query) {
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
    });

    if (!res.ok) return [];

    const html = await res.text();
    const $ = cheerio.load(html);
    const results = [];

    $('.result').each((i, el) => {
      if (i >= 6) return;
      const titleEl = $(el).find('.result__title a');
      const snippetEl = $(el).find('.result__snippet');
      const title = titleEl.text().trim();
      const rawUrl = titleEl.attr('href') || '';
      
      let cleanUrl = rawUrl;
      if (rawUrl.includes('uddg=')) {
        const match = rawUrl.match(/uddg=([^&]+)/);
        if (match) cleanUrl = decodeURIComponent(match[1]);
      }

      const content = snippetEl.text().trim();

      if (title && cleanUrl) {
        results.push({
          title,
          url: cleanUrl,
          content,
          engine: 'ddg-fallback',
        });
      }
    });

    return results;
  } catch (err) {
    console.error('Fallback DDG search failed:', err);
    return [];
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
