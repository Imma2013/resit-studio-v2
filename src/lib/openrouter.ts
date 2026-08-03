// OpenRouter streaming completion client.
// Supports primary + fallback model configuration via environment variables.

export const PRIMARY_MODEL =
  process.env.OPENROUTER_PRIMARY_MODEL || 'google/gemma-4-26b-a4b-it:free';
export const FALLBACK_MODEL =
  process.env.OPENROUTER_FALLBACK_MODEL || 'openai/gpt-oss-20b:free';

export async function fetchOpenRouterStream(
  apiKey: string,
  modelName: string,
  systemPrompt: string,
  userPrompt: string
): Promise<Response> {
  return fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer':
        process.env.NEXT_PUBLIC_APP_URL || 'https://quill-search.vercel.app',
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
      max_tokens: 1200,
    }),
  });
}
