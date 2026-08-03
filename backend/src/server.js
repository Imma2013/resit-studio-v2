const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { searchSearxng, extractDomain } = require('./searxng');
const { fetchAndExtractPage, rankAndFilterQuotes } = require('./scraper');
const { PRIMARY_MODEL, FALLBACK_MODEL, fetchOpenRouterStream } = require('./openrouter');

const app = express();
const PORT = process.env.PORT || 10000;
const DEFAULT_OPENROUTER_KEY = process.env.OPENROUTER_API_KEY || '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';

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Quill Backend API' });
});

app.post('/api/search', async (req, res) => {
  try {
    const { query, openRouterKey, model } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const apiKey = openRouterKey || DEFAULT_OPENROUTER_KEY;
    if (!apiKey) {
      return res.status(401).json({ error: 'OpenRouter API key is required.' });
    }

    // Step 1: Execute SearXNG Search
    const searchResults = await searchSearxng(query, process.env.SEARXNG_URL);

    if (searchResults.length === 0) {
      return res.status(404).json({ error: 'No web search results found.' });
    }

    const sources = searchResults.map(r => ({
      title: r.title,
      url: r.url,
      domain: extractDomain(r.url),
      snippet: r.content,
    }));

    // Step 2: Extract verbatim quotes
    const pageScrapes = await Promise.all(
      searchResults.slice(0, 5).map(r => fetchAndExtractPage(r.url, r.title))
    );

    const rawItems = [];
    pageScrapes.forEach(p => {
      p.verbatimQuotes.forEach(q => rawItems.push({ url: p.url, domain: p.domain, text: q }));
      p.paragraphs.forEach(pr => rawItems.push({ url: p.url, domain: p.domain, text: pr }));
    });

    const rankedQuotes = rankAndFilterQuotes(query, rawItems);

    // Step 3: Stream SSE response
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const metaChunk = JSON.stringify({
      type: 'metadata',
      sources: sources.map(s => ({ ...s, quoteCount: rankedQuotes.filter(q => q.sourceUrl === s.url).length })),
      quotes: rankedQuotes,
    }) + '\n---META---\n';

    res.write(metaChunk);

    const sourcesContext = sources.map((s, idx) => `[${idx + 1}] ${s.title} (${s.domain}): ${s.url}`).join('\n');
    const quotesContext = rankedQuotes
      .map((q, idx) => `Quote Candidate ${idx + 1} from ${q.authorOrPublisher} (${q.sourceUrl}):\n"${q.verbatimQuote}"`)
      .join('\n\n');

    const systemPrompt = `You are Quill, an ultra-clean analytical AI search assistant that writes answers in the style of Owaves and top analytical publications.

CRITICAL GROUND RULES (OWAVES EDITORIAL STYLE):
1. YOUR PRIMARY DUTY IS TO USE VERBATIM QUOTES. Do NOT rely solely on paraphrased summaries.
2. Render verbatim quotes naturally with clean quotation marks: “...”
3. Below every quote, include an explicit attribution line with source name and inline citation badge:
   — Author / Source Name [1]
4. Follow each quote with concise context commentary.
5. Structure your response into clear topic subheadings (e.g. ### 6:30 AM: Work or ### Product Focus: Speed).
6. Ultra-clean typography, zero fluff.`;

    const userPrompt = `Query: "${query}"

PRIMARY VERIFIED SOURCES:
${sourcesContext}

AVAILABLE DIRECT VERBATIM QUOTES:
${quotesContext}

Synthesize a clean, analytical Owaves-style answer to the query using the direct quotes above.`;

    const chosenModel = model || PRIMARY_MODEL;
    let streamRes = await fetchOpenRouterStream(apiKey, chosenModel, systemPrompt, userPrompt);

    if (!streamRes.ok && chosenModel === PRIMARY_MODEL) {
      console.warn(`Primary model (${PRIMARY_MODEL}) failed, switching to fallback (${FALLBACK_MODEL})...`);
      streamRes = await fetchOpenRouterStream(apiKey, FALLBACK_MODEL, systemPrompt, userPrompt);
    }

    if (!streamRes.ok) {
      const errText = await streamRes.text();
      res.write(`\n\n[Error from OpenRouter: ${errText}]`);
      return res.end();
    }

    const reader = streamRes.body.getReader();
    const decoder = new TextDecoder('utf-8');

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const dataStr = line.replace('data: ', '').trim();
          if (dataStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(dataStr);
            const content = parsed.choices?.[0]?.delta?.content || '';
            if (content) res.write(content);
          } catch {
            // Ignore partial SSE
          }
        }
      }
    }

    res.end();
  } catch (err) {
    console.error('Search API error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    } else {
      res.write(`\n\n[Server Error: ${err.message}]`);
      res.end();
    }
  }
});

app.listen(PORT, () => {
  console.log(`Quill Backend Service running on port ${PORT}`);
});
