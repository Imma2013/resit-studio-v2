import { NextRequest } from 'next/server';
import { searchWithFirecrawl } from '@/lib/firecrawl';
import { fetchOpenRouterStream, PRIMARY_MODEL } from '@/lib/openrouter';

export const runtime = 'nodejs';

function extractDomain(urlStr: string) {
  try {
    return new URL(urlStr).hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { query, openRouterKey, model, firecrawlKey } = body;

    if (!query) {
      return new Response(JSON.stringify({ error: 'Query is required' }), { status: 400 });
    }

    const apiKey = openRouterKey || process.env.OPENROUTER_API_KEY || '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';
    const fcKey = firecrawlKey || process.env.FIRECRAWL_API_KEY || 'fc-8e1e7eaf4d5b4102be4fe88c62c72872';

    // Check if external backend URL is specified, else execute inline Vercel API handler
    if (process.env.BACKEND_URL) {
      try {
        const agentResponse = await fetch(`${process.env.BACKEND_URL}/api/agent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query, openRouterKey: apiKey, model }),
        });

        if (agentResponse.ok && agentResponse.body) {
          return new Response(agentResponse.body, {
            headers: {
              'Content-Type': 'text/event-stream; charset=utf-8',
              'Cache-Control': 'no-cache, no-transform',
              'Connection': 'keep-alive',
            },
          });
        }
      } catch (backendErr) {
        console.warn('[Alpine Proxy] External backend unreachable, falling back to direct Vercel handler');
      }
    }

    // Direct Firecrawl + OpenRouter inline execution
    const searchResults = await searchWithFirecrawl(query, fcKey);

    const sources = searchResults.map((item, idx) => ({
      title: item.title,
      url: item.url,
      domain: extractDomain(item.url),
      quoteCount: 1,
      snippet: item.description,
    }));

    const quotes = searchResults.slice(0, 3).map((item, idx) => ({
      id: `Q${idx + 1}`,
      sourceUrl: item.url,
      authorOrPublisher: extractDomain(item.url),
      verbatimQuote: item.markdown ? item.markdown.substring(0, 350) : item.description || '',
      qualityScore: 9,
    }));

    const contextText = searchResults
      .map(
        (r, i) =>
          `Source [Q${i + 1}] (${r.title} - ${r.url}):\n${r.markdown || r.description || ''}`
      )
      .join('\n\n');

    const systemPrompt = `You are Alpine, an ultra-clean, quote-first AI search engine.
Synthesize structured search answers combining Perplexity/Claude analytical sections with Owaves/Lenny's Newsletter style editorial quotes.

Formatting Rules:
1. Divide your response into clear markdown sections starting with ### (e.g. ### Overview, ### Key Insights).
2. Format verbatim quotes with prominent blockquote syntax and speaker/source attributions like:
   > "Exact quote text here..."
   — Speaker or Source Name
3. Insert [[quote:Q1]] placeholders or direct block quotes for evidence excerpt quotes.
4. Keep the tone authoritative, clear, and grounded strictly in the provided search results.`;

    const userPrompt = `Query: ${query}\n\nSearch Context:\n${contextText}\n\nProvide the Alpine evidence search report now.`;

    const selectedModel = model || PRIMARY_MODEL;
    const openRouterResponse = await fetchOpenRouterStream(
      apiKey,
      selectedModel,
      systemPrompt,
      userPrompt
    );

    if (!openRouterResponse.ok) {
      const errText = await openRouterResponse.text();
      return new Response(JSON.stringify({ error: `OpenRouter API error: ${errText}` }), {
        status: 500,
      });
    }

    const encoder = new TextEncoder();
    const customStream = new ReadableStream({
      async start(controller) {
        // Send metadata header first
        const metaPayload = JSON.stringify({ type: 'metadata', sources, quotes }) + '\n---META---\n';
        controller.enqueue(encoder.encode(metaPayload));

        if (openRouterResponse.body) {
          const reader = openRouterResponse.body.getReader();
          const decoder = new TextDecoder();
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
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content || '';
                if (content) {
                  controller.enqueue(encoder.encode(content));
                }
              } catch {
                // Ignore incomplete line
              }
            }
          }
        }
        controller.close();
      },
    });

    return new Response(customStream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });
  } catch (err) {
    console.error('[Alpine API] Unhandled error:', (err as Error).message);
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500 });
  }
}
