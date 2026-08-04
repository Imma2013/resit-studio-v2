const PRIMARY_MODEL = process.env.OPENROUTER_PRIMARY_MODEL || 'google/gemma-4-26b-a4b-it:free';
const FALLBACK_MODEL = process.env.OPENROUTER_FALLBACK_MODEL || 'openai/gpt-oss-20b:free';

async function fetchOpenRouterStream(apiKey, modelName, systemPrompt, userPrompt) {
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
      max_tokens: 1200,
    }),
  });
}

module.exports = { PRIMARY_MODEL, FALLBACK_MODEL, fetchOpenRouterStream };
