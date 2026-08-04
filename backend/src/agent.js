const OpenAI = require('openai');
const { searchFirecrawl } = require('./firecrawl');

async function runAgenticSearch(query, openRouterKey, modelName) {
  const openai = new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: openRouterKey || process.env.OPENROUTER_API_KEY || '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',
    defaultHeaders: {
      'HTTP-Referer': 'https://alpine-search.vercel.app',
      'X-Title': 'Alpine AI Agent',
    },
  });

  const tools = [
    {
      type: "function",
      function: {
        name: "search_firecrawl",
        description: "Search the web and extract page markdown content exclusively using Firecrawl.",
        parameters: {
          type: "object",
          properties: {
            search_query: { type: "string" },
          },
          required: ["search_query"],
        },
      },
    }
  ];

  const systemPrompt = `You are Alpine, an ultra-clean, quote-first AI search engine.
Your goal is to answer queries by combining Perplexity/Claude structured synthesis with Owaves/Lenny's Newsletter editorial verbatim blockquotes.

CRITICAL INSTRUCTIONS:
1. Always use search_firecrawl to retrieve web evidence.
2. Group your final answer into structured markdown sections starting with ### headings (e.g. ### Overview, ### Key Strategies, ### Primary Takeaways).
3. Whenever you find authentic quotes or human statements in the sources, include them as explicit blockquotes with left vertical bars, styled with double quotes and speaker attributions like:
   > "Verbatim quote text here..."
   — [Speaker Name or Publication]
4. Include source link chips [Domain] for key claims.
5. Ground every claim in retrieved evidence. Never hallucinate.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: query }
  ];

  let loopCount = 0;
  while (loopCount < 4) {
    loopCount++;
    console.log(`[Alpine Agent] Iteration ${loopCount} for query: ${query}`);
    
    const response = await openai.chat.completions.create({
      model: modelName || 'openai/gpt-oss-20b:free',
      messages: messages,
      tools: tools,
      tool_choice: "auto",
    });
    
    const responseMessage = response.choices[0].message;
    messages.push(responseMessage);
    
    if (responseMessage.tool_calls && responseMessage.tool_calls.length > 0) {
      for (const toolCall of responseMessage.tool_calls) {
        let toolResult = "";
        try {
          const args = JSON.parse(toolCall.function.arguments);
          if (toolCall.function.name === 'search_firecrawl') {
            console.log(`[Alpine Agent] Running search_firecrawl for: ${args.search_query}`);
            const results = await searchFirecrawl(args.search_query);
            toolResult = JSON.stringify(results.slice(0, 5));
          }
        } catch (e) {
          toolResult = `Error running Firecrawl: ${e.message}`;
        }
        messages.push({
          tool_call_id: toolCall.id,
          role: "tool",
          name: toolCall.function.name,
          content: toolResult,
        });
      }
    } else {
      return responseMessage.content;
    }
  }
  
  return "Alpine agent reached maximum tool iterations.";
}

module.exports = { runAgenticSearch };
