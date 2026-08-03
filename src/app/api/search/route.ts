import { NextRequest } from 'next/server';
import { searchSearxng } from '@/lib/searxng';
import { fetchAndExtractPage, extractDomain } from '@/lib/scraper';
import { rankAndFilterQuotes } from '@/lib/quoteRanker';
import { PRIMARY_MODEL, FALLBACK_MODEL, fetchOpenRouterStream } from '@/lib/openrouter';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { query, openRouterKey, model } = await req.json();

    if (!query) {
      return new Response(JSON.stringify({ error: 'Query is required' }), { status: 400 });
    }

    const apiKey = openRouterKey || process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'OpenRouter API key is required. Please set your API key in settings.' }),
        { status: 401 }
      );
    }

    // Step 1: Execute SearXNG Search
    const searchResults = await searchSearxng(query);

    if (searchResults.length === 0) {
      return new Response(JSON.stringify({ error: 'No web search results found for this query.' }), { status: 404 });
    }

    const sources = searchResults.map(r => ({
      title: r.title,
      url: r.url,
      domain: extractDomain(r.url),
      snippet: r.content,
    }));

    // Step 2: Extract verbatim quotes & rank them
    const pageScrapes = await Promise.all(
      searchResults.slice(0, 5).map(r => fetchAndExtractPage(r.url, r.title))
    );

    const rawItems: { url: string; domain: string; text: string }[] = [];
    pageScrapes.forEach(p => {
      p.verbatimQuotes.forEach(q => rawItems.push({ url: p.url, domain: p.domain, text: q }));
      p.paragraphs.forEach(pr => rawItems.push({ url: p.url, domain: p.domain, text: pr }));
    });

    const rankedQuotes = rankAndFilterQuotes(query, rawItems);

    // Step 3: Stream OpenRouter response using TransformStream (with primary & fallback models)
    const encoder = new TextEncoder();
    const customReadable = new ReadableStream({
      async start(controller) {
        // Send initial metadata chunk (sources & quotes)
        const metaChunk = JSON.stringify({
          type: 'metadata',
          sources: sources.map((s, idx) => ({ ...s, quoteCount: rankedQuotes.filter(q => q.sourceUrl === s.url).length })),
          quotes: rankedQuotes,
        }) + '\n---META---\n';

        controller.enqueue(encoder.encode(metaChunk));

        try {
          const sourcesContext = sources.map((s, idx) => `[${idx + 1}] ${s.title} (${s.domain}): ${s.url}`).join('\n');
          const quotesContext = rankedQuotes
            .map((q, idx) => `Quote Candidate ${idx + 1} from ${q.authorOrPublisher} (${q.sourceUrl}):\n"${q.verbatimQuote}"`)
            .join('\n\n');

          const systemPrompt = `You are Quill, an elite analytical AI search assistant that writes answers in the style of top-tier newsletters (like Lenny's Newsletter and Owaves).

CRITICAL GROUND RULES:
1. YOUR PRIMARY DUTY IS TO USE VERBATIM QUOTES. Do NOT rely solely on paraphrased summaries.
2. Format quotes using Markdown Blockquotes (\`> \`).
3. Inside each blockquote, BOLD key impactful phrases or takeaways.
4. Below every blockquote, include an explicit attribution line with the source domain and inline citation badge:
   \`— Author / Source Name [1]\`
5. Structure your response into clear topic subheadings (e.g., \`### 1. Early Focus & Differentiation\`).
6. Be concise, authoritative, and deeply engaging. Never invent facts.`;

          const userPrompt = `Query: "${query}"

PRIMARY VERIFIED SOURCES:
${sourcesContext}

AVAILABLE DIRECT VERBATIM QUOTES:
${quotesContext}

Synthesize a comprehensive, analytical newsletter-style answer to the user's query utilizing the direct quotes above.`;

          const chosenModel = model || PRIMARY_MODEL;
          let response = await fetchOpenRouterStream(apiKey, chosenModel, systemPrompt, userPrompt);

          // Fallback to fallback model if primary fails
          if (!response.ok && chosenModel === PRIMARY_MODEL) {
            console.warn(`Primary model (${PRIMARY_MODEL}) failed, switching to fallback (${FALLBACK_MODEL})...`);
            response = await fetchOpenRouterStream(apiKey, FALLBACK_MODEL, systemPrompt, userPrompt);
          }

          if (!response.ok) {
            const errText = await response.text();
            controller.enqueue(encoder.encode(`\n\n[Error from OpenRouter: ${errText}]`));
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
                  // Skip invalid JSON chunks
                }
              }
            }
          }
        } catch (err) {
          controller.enqueue(encoder.encode(`\n\n[Streaming Error: ${(err as Error).message}]`));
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
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500 });
  }
}
