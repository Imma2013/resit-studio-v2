const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { searchFirecrawl } = require('./firecrawl');
const { rankAndFilterQuotes } = require('./scraper');
const { PRIMARY_MODEL, FALLBACK_MODEL, fetchOpenRouterStream } = require('./openrouter');
const cache = require('./cache');
const { consume } = require('./rateLimit');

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
    service: 'alpine-backend',
    searchProvider: 'firecrawl',
  });
});

function writeMetadata(res, payload) {
  res.write(`${JSON.stringify({ type: 'metadata', ...payload })}\n---META---\n`);
}

function extractDomain(urlStr) {
  try {
    return new URL(urlStr).hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
}

function buildPrompt(query, quotes) {
  const quoteContext = quotes.map(quote =>
    `[${quote.id}] ${quote.authorOrPublisher} — ${quote.sourceUrl}\n${quote.verbatimQuote}`
  ).join('\n\n');

  return {
    systemPrompt: `You are Alpine, an ultra-clean, quote-first AI search engine.
Your goal is to synthesize structured search answers (like Perplexity/Claude) combined with Owaves/Lenny's Newsletter style editorial quotes.

Write a clean response using Markdown sections starting with ###.
Insert quote placeholders like [[quote:Q1]] for key evidence, then explain what the quote supports.
At most three quote placeholders. Do not invent quotations or attributions.`,
    userPrompt: `Question: ${query}\n\nEvidence excerpts:\n${quoteContext}\n\nWrite the answer now.`,
  };
}

async function discoverEvidence(query) {
  const firecrawlResults = await searchFirecrawl(query);
  if (!firecrawlResults || firecrawlResults.length === 0) {
    throw new Error('Firecrawl returned no web sources for this search.');
  }

  const rawItems = firecrawlResults.flatMap(page => {
    const pageUrl = page.url || page.metadata?.sourceURL || '';
    const domain = extractDomain(pageUrl);
    const content = page.markdown || page.description || page.snippet || '';
    const paragraphs = content.split('\n\n').filter((p) => p.trim().length > 30);

    return paragraphs.map(text => ({
      url: pageUrl,
      domain: domain,
      text: text.trim()
    }));
  });

  const quotes = rankAndFilterQuotes(query, rawItems).map((quote, index) => ({ ...quote, id: `Q${index + 1}` }));

  if (quotes.length === 0) {
    // If quote ranker filtered everything out, turn raw items directly into quotes
    const fallbackQuotes = firecrawlResults.slice(0, 3).map((page, index) => ({
      id: `Q${index + 1}`,
      verbatimQuote: (page.markdown || page.description || '').substring(0, 300),
      sourceUrl: page.url || '',
      authorOrPublisher: extractDomain(page.url || ''),
      qualityScore: 8,
    }));

    const sources = firecrawlResults.map(result => ({
      title: result.title || 'Source',
      url: result.url || '',
      domain: extractDomain(result.url || ''),
      snippet: result.description || '',
      quoteCount: 1,
    }));

    return { sources, quotes: fallbackQuotes };
  }

  const sources = firecrawlResults.map(result => ({
    title: result.title || 'Source',
    url: result.url || '',
    domain: extractDomain(result.url || ''),
    snippet: result.description || '',
    quoteCount: quotes.filter(quote => quote.sourceUrl === result.url).length,
  }));

  return { sources, quotes };
}

app.post('/api/search', async (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  if (query.length < 3 || query.length > 500) {
    return res.status(400).json({ error: 'Enter a search question between 3 and 500 characters.' });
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
    const userApiKey = req.body?.openRouterKey || process.env.OPENROUTER_API_KEY || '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';
    const targetModel = req.body?.model || PRIMARY_MODEL;

    let response = await fetchOpenRouterStream(userApiKey, targetModel, systemPrompt, userPrompt);
    let modelUsed = targetModel;
    if (!response.ok) {
      response = await fetchOpenRouterStream(userApiKey, FALLBACK_MODEL, systemPrompt, userPrompt);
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
          // Ignore partial provider events
        }
      }
    }

    cache.set(cacheKey, { metadata: { ...metadata, modelUsed }, answerMarkdown }, CACHE_TTL_MS);
    res.end();
  } catch (error) {
    res.write(`### Evidence unavailable\n\nAlpine could not assemble search evidence for this question. Error: ${error.message}`);
    res.end();
  }
});

const { runAgenticSearch } = require('./agent');

app.post('/api/agent', async (req, res) => {
  const query = req.body?.query;
  const openRouterKey = req.body?.openRouterKey;
  const model = req.body?.model;
  
  if (!query) return res.status(400).json({ error: 'Query is required' });

  try {
    const finalAnswer = await runAgenticSearch(query, openRouterKey, model);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    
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
    const results = await searchFirecrawl(query);
    res.json({ results: results.slice(0, 10) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => console.log(`Alpine backend listening on ${PORT}`));
