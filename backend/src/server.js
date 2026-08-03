const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { searchSearxng, extractDomain } = require('./searxng');
const { searchDuckDuckGoMcp } = require('./duckduckgo');
const { fetchAndExtractPage, rankAndFilterQuotes } = require('./scraper');
const { PRIMARY_MODEL, FALLBACK_MODEL, fetchOpenRouterStream } = require('./openrouter');
const cache = require('./cache');
const { consume } = require('./rateLimit');
const { scrapeWithPlaywright } = require('./playwrightScraper');

const app = express();
const PORT = process.env.PORT || 10000;
const CACHE_TTL_MS = Number(process.env.SEARCH_CACHE_TTL_MS || 1000 * 60 * 60 * 6);
const RATE_LIMIT = Number(process.env.SEARCH_RATE_LIMIT || 12);
const RATE_WINDOW_MS = Number(process.env.SEARCH_RATE_WINDOW_MS || 1000 * 60 * 60);

app.set('trust proxy', 1);
app.use(cors({ origin: process.env.ALLOWED_ORIGIN?.split(',') || true, methods: ['GET', 'POST'] }));
app.use(express.json({ limit: '12kb' }));

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'quill-backend',
    searchProvider: process.env.SEARXNG_URL ? 'searxng' : 'unconfigured',
    duckDuckGoFallbackEnabled: Boolean(process.env.DDG_MCP_SEARCH_URL),
  });
});

function writeMetadata(res, payload) {
  res.write(`${JSON.stringify({ type: 'metadata', ...payload })}\n---META---\n`);
}

function buildPrompt(query, quotes) {
  const quoteContext = quotes.map(quote =>
    `[${quote.id}] ${quote.authorOrPublisher} — ${quote.sourceUrl}\n${quote.verbatimQuote}`
  ).join('\n\n');

  return {
    systemPrompt: `You are Quill, an evidence-first search writer. Write a concise newsletter-style answer using only the supplied evidence excerpts. Never invent a quotation, attribution, date, statistic, or source. Do not claim an excerpt is human-verified. If the evidence is weak or conflicting, say so plainly.\n\nUse Markdown sections beginning with ###. For each key section, insert exactly one quote placeholder such as [[quote:Q1]], then explain what the excerpt supports. Do not write quotation marks or attribution lines yourself; Quill renders the exact source text for every placeholder. Use at most three quote placeholders and only the IDs provided.`,
    userPrompt: `Question: ${query}\n\nEvidence excerpts:\n${quoteContext}\n\nWrite the answer now.`,
  };
}

async function discoverEvidence(query) {
  let searchResults = await searchSearxng(query, process.env.SEARXNG_URL);
  if (searchResults.length < 3) {
    const fallbackResults = await searchDuckDuckGoMcp(query);
    const seenUrls = new Set(searchResults.map(result => result.url));
    searchResults = [...searchResults, ...fallbackResults.filter(result => !seenUrls.has(result.url))].slice(0, 8);
  }
  if (searchResults.length === 0) throw new Error('No web sources were available for this search.');

  const pages = await Promise.all(searchResults.slice(0, 5).map(result => fetchAndExtractPage(result.url, result.title)));
  const rawItems = pages.flatMap(page => [
    ...page.verbatimQuotes.map(text => ({ url: page.url, domain: page.domain, text })),
    ...page.paragraphs.map(text => ({ url: page.url, domain: page.domain, text })),
  ]);
  const quotes = rankAndFilterQuotes(query, rawItems).map((quote, index) => ({ ...quote, id: `Q${index + 1}` }));

  if (quotes.length === 0) {
    throw new Error('Quill found sources, but not enough readable evidence to write a quoted answer.');
  }

  const sources = searchResults.map(result => ({
    title: result.title,
    url: result.url,
    domain: extractDomain(result.url),
    snippet: result.content,
    quoteCount: quotes.filter(quote => quote.sourceUrl === result.url).length,
  }));
  return { sources, quotes };
}

app.post('/api/search', async (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  if (query.length < 3 || query.length > 500) {
    return res.status(400).json({ error: 'Enter a search question between 3 and 500 characters.' });
  }
  if (!process.env.OPENROUTER_API_KEY) {
    return res.status(503).json({ error: 'Quill is missing its server-side OpenRouter configuration.' });
  }

  const rate = consume(req.ip, { limit: RATE_LIMIT, windowMs: RATE_WINDOW_MS });
  if (!rate.allowed) {
    res.setHeader('Retry-After', Math.ceil(rate.retryAfterMs / 1000));
    return res.status(429).json({ error: 'Search limit reached. Please try again later.' });
  }

  res.setHeader('X-RateLimit-Remaining', String(rate.remaining));
  const cacheKey = cache.normalizeQuery(query);
  const cached = cache.get(cacheKey);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  if (cached) {
    writeMetadata(res, { ...cached.metadata, cached: true });
    res.write(cached.answerMarkdown);
    return res.end();
  }

  try {
    const metadata = await discoverEvidence(query);
    writeMetadata(res, { ...metadata, cached: false });
    const { systemPrompt, userPrompt } = buildPrompt(query, metadata.quotes);
    let response = await fetchOpenRouterStream(process.env.OPENROUTER_API_KEY, PRIMARY_MODEL, systemPrompt, userPrompt);
    let modelUsed = PRIMARY_MODEL;
    if (!response.ok) {
      response = await fetchOpenRouterStream(process.env.OPENROUTER_API_KEY, FALLBACK_MODEL, systemPrompt, userPrompt);
      modelUsed = FALLBACK_MODEL;
    }
    if (!response.ok || !response.body) throw new Error('The answer model is temporarily unavailable.');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let answerMarkdown = '';
    let incompleteLine = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = (incompleteLine + decoder.decode(value, { stream: true })).split('\n');
      incompleteLine = lines.pop() || '';
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = line.slice(6).trim();
        if (!data || data === '[DONE]') continue;
        try {
          const content = JSON.parse(data).choices?.[0]?.delta?.content || '';
          if (content) {
            answerMarkdown += content;
            res.write(content);
          }
        } catch {
          // An incomplete provider event is ignored rather than rendered as answer text.
        }
      }
    }

    cache.set(cacheKey, { metadata: { ...metadata, modelUsed }, answerMarkdown }, CACHE_TTL_MS);
    res.end();
  } catch (error) {
    res.write(`### Evidence unavailable\n\nQuill could not assemble enough readable source evidence for this question. ${error.message}`);
    res.end();
  }
});

// --- NEW TOOL ENDPOINTS FOR VERCEL FRONTEND ---

const { runAgenticSearch } = require('./agent');

app.post('/api/agent', async (req, res) => {
  const query = req.body?.query;
  const openRouterKey = req.body?.openRouterKey;
  const model = req.body?.model;
  
  if (!query) return res.status(400).json({ error: 'Query is required' });

  try {
    const finalAnswer = await runAgenticSearch(query, openRouterKey, model);
    // Vercel frontend expects an SSE stream, so we simulate the final stream chunk
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    
    // Write out the meta chunk if needed, but here we just stream the markdown
    const encoder = new TextEncoder();
    res.write(finalAnswer);
    res.end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/tools/search', async (req, res) => {
  const query = req.body?.query;
  if (!query) return res.status(400).json({ error: 'Query is required' });

  try {
    let results = [];
    if (process.env.SEARXNG_URL) {
      try {
        results = await searchSearxng(query, process.env.SEARXNG_URL);
      } catch (e) {
        console.warn('SearXNG failed, falling back to DDG', e.message);
      }
    }
    
    if (results.length === 0) {
      const fallbackResults = await searchDuckDuckGoMcp(query);
      results = fallbackResults;
    }
    
    res.json({ results: results.slice(0, 10) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/tools/scrape', async (req, res) => {
  const url = req.body?.url;
  if (!url) return res.status(400).json({ error: 'URL is required' });

  try {
    const data = await scrapeWithPlaywright(url);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => console.log(`Quill backend listening on ${PORT}`));
