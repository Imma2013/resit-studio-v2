import { RankedQuote } from './quoteRanker';

export const PRIMARY_MODEL = 'google/gemma-4-26b-a4b-it:free';
export const FALLBACK_MODEL = 'openai/gpt-oss-20b:free';

export interface StreamNewsletterOptions {
  query: string;
  quotes: RankedQuote[];
  sources: { title: string; url: string; domain: string }[];
  apiKey: string;
  model?: string;
  onChunk: (chunk: string) => void;
}

export async function fetchOpenRouterStream(
  apiKey: string,
  modelName: string,
  systemPrompt: string,
  userPrompt: string
) {
  return await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://quill-search.vercel.app',
      'X-Title': 'Quill AI Search',
    },
    body: JSON.stringify({
      model: modelName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      stream: true,
      temperature: 0.2,
    }),
  });
}
