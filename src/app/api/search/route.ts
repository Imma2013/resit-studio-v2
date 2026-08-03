import { NextRequest } from 'next/server';
import { searchDuckDuckGo } from '@/lib/duckduckgo';
import { searchSearxng, extractDomain } from '@/lib/searxng';
import { fetchAndExtractPage } from '@/lib/scraper';
import { rankAndFilterQuotes } from '@/lib/quoteRanker';
import { PRIMARY_MODEL, FALLBACK_MODEL, fetchOpenRouterStream } from '@/lib/openrouter';

export const runtime = 'nodejs';

interface SearchResult {
  title: string;
  url: string;
  content: string;
  engine: string;
}

/**
 * Multi-provider search cascade:
 * 1. DuckDuckGo (HTML scrape + duck-duck-scrape lib)
 * 2. SearXNG (if SEARXNG_URL is configured)
 *
 * Deduplicates across all providers and returns up to 8 results.
 */
async function discoverSources(query: string): Promise<SearchResult[]> {
  const allResults: SearchResult[] = [];
  const seenUrls = new Set<string>();

  function addResults(results: SearchResult[]) {
    for (const r of results) {
      if (r.url && !seenUrls.has(r.url)) {
        seenUrls.add(r.url);
        allResults.push(r);
      }
    }
  }

  // Provider 1: DuckDuckGo (HTML scrape → duck-duck-scrape lib)
  try {
    const ddgResults = await searchDuckDuckGo(query);
    addResults(ddgResults);
    console.log(`[Quill] DDG returned ${ddgResults.length} results`);
  } catch (err) {
    console.warn('[Quill] DDG search failed:', (err as Error).message);
  }

  // Provider 2: SearXNG (optional fallback — only if configured and we need more)
  if (allResults.length < 5 && process.env.SEARXNG_URL) {
    try {
      const searxResults = await searchSearxng(query, process.env.SEARXNG_URL);
      addResults(searxResults);
      console.log(`[Quill] SearXNG returned ${searxResults.length} results (total: ${allResults.length})`);
    } catch (err) {
      console.warn('[Quill] SearXNG fallback failed:', (err as Error).message);
    }
  }

  console.log(`[Quill] Total unique sources: ${allResults.length} for query: "${query.substring(0, 50)}"`);
  return allResults.slice(0, 8);
}

export async function POST(req: NextRequest) {
  try {
    const { query, openRouterKey, model } = await req.json();

    if (!query) {
      return new Response(JSON.stringify({ error: 'Query is required' }), { status: 400 });
    }

    const apiKey = openRouterKey || process.env.OPENROUTER_API_KEY || '';
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'OpenRouter API key is required. Please set your API key in settings.' }),
        { status: 401 }
      );
    }

    // Step 1: Multi-provider search cascade
    const searchResults = await discoverSources(query);

    if (searchResults.length === 0) {
      return new Response(JSON.stringify({ error: 'No web search results found. All search providers returned empty results.' }), { status: 404 });
    }

    const sources = searchResults.map(r => ({
      title: r.title,
      url: r.url,
      domain: extractDomain(r.url),
      snippet: r.content,
    }));

    // Step 2: Extract verbatim quotes & rank them for factual density
    const pageScrapes = await Promise.all(
      searchResults.slice(0, 5).map(r => fetchAndExtractPage(r.url, r.title))
    );

    const rawItems: { url: string; domain: string; text: string }[] = [];
    pageScrapes.forEach(p => {
      p.verbatimQuotes.forEach(q => rawItems.push({ url: p.url, domain: p.domain, text: q }));
      p.paragraphs.forEach(pr => rawItems.push({ url: p.url, domain: p.domain, text: pr }));
    });

    const rankedQuotes = rankAndFilterQuotes(query, rawItems);

    // Step 3: Stream OpenRouter response
    const encoder = new TextEncoder();
    const customReadable = new ReadableStream({
      async start(controller) {
        // Send initial metadata chunk (sources & quotes)
        const metaChunk = JSON.stringify({
          type: 'metadata',
          sources: sources.map(s => ({ ...s, quoteCount: rankedQuotes.filter(q => q.sourceUrl === s.url).length })),
          quotes: rankedQuotes,
        }) + '\n---META---\n';

        controller.enqueue(encoder.encode(metaChunk));

        try {
          const sourcesContext = sources.map((s, idx) => `[${idx + 1}] ${s.title} (${s.domain}): ${s.url}`).join('\n');
          const quotesContext = rankedQuotes
            .map((q, idx) => `Quote Candidate ${idx + 1} from ${q.authorOrPublisher} (${q.sourceUrl}):\n"${q.verbatimQuote}"`)
            .join('\n\n');

          const systemPrompt = `You are Quill, an ultra-clean analytical AI search assistant that writes answers in the style of Owaves and top analytical publications.

CRITICAL GROUND RULES (OWAVES EDITORIAL STYLE):
1. YOUR PRIMARY DUTY IS TO USE VERBATIM QUOTES. Do NOT rely solely on paraphrased summaries.
2. Render verbatim quotes naturally with clean quotation marks: "..."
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
          let response = await fetchOpenRouterStream(apiKey, chosenModel, systemPrompt, userPrompt);

          // Fallback to fallback model if primary fails
          if (!response.ok && chosenModel === PRIMARY_MODEL) {
            console.warn(`[Quill] Primary model (${PRIMARY_MODEL}) failed, switching to fallback (${FALLBACK_MODEL})...`);
            response = await fetchOpenRouterStream(apiKey, FALLBACK_MODEL, systemPrompt, userPrompt);
          }

          if (!response.ok) {
            const errText = await response.text();
            console.error(`[Quill] OpenRouter error: ${errText}`);
            controller.enqueue(encoder.encode(`\n\n### Answer Unavailable\n\nQuill found sources but the AI model returned an error. Please try again in a moment.`));
            controller.close();
            return;
          }

          const reader = response.body?.getReader();
          if (!reader) {
            controller.close();
            return;
          }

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
                  if (content) {
                    controller.enqueue(encoder.encode(content));
                  }
                } catch {
                  // Skip invalid JSON
                }
              }
            }
          }
        } catch (err) {
          console.error('[Quill] Streaming error:', (err as Error).message);
          controller.enqueue(encoder.encode(`\n\n### Streaming Error\n\n${(err as Error).message}`));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(customReadable, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });
  } catch (err) {
    console.error('[Quill] Unhandled error:', (err as Error).message);
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500 });
  }
}
