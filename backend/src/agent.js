const OpenAI = require('openai');
const { searchDuckDuckGoMcp } = require('./duckduckgo');
const { scrapeWithPlaywright } = require('./playwrightScraper');

async function runAgenticSearch(query, openRouterKey, modelName) {
  const openai = new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: openRouterKey || process.env.OPENROUTER_API_KEY,
    defaultHeaders: {
      'HTTP-Referer': 'https://quill-search.vercel.app',
      'X-Title': 'Quill AI Agent',
    },
  });

  const tools = [
    {
      type: "function",
      function: {
        name: "search_web",
        description: "Search the web to find relevant URLs using DuckDuckGo.",
        parameters: {
          type: "object",
          properties: {
            search_query: { type: "string" },
          },
          required: ["search_query"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "read_page",
        description: "Fetch and read the full text content of a specific webpage url. Use this on search results to gather detailed evidence.",
        parameters: {
          type: "object",
          properties: {
            url: { type: "string" },
          },
          required: ["url"],
        },
      },
    }
  ];

  const messages = [
    {
      role: 'system',
      content: `You are Quill, an ultra-clean analytical AI search assistant.
1. Use the search_web tool to find information.
2. Read 1 or 2 relevant URLs using read_page.
3. Then output your final answer directly to the user in a clean, professional markdown format with citations.
Never guess information; always rely on the web search.`
    },
    {
      role: 'user',
      content: query
    }
  ];

  let loopCount = 0;
  while (loopCount < 5) {
    loopCount++;
    console.log(`[Agent] Iteration ${loopCount} for query: ${query}`);
    
    // Call the model (no streaming during tool loop)
    const response = await openai.chat.completions.create({
      model: modelName || 'google/gemma-4-26b-a4b-it:free',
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
          if (toolCall.function.name === 'search_web') {
            console.log(`[Agent] Running search_web for: ${args.search_query}`);
            const results = await searchDuckDuckGoMcp(args.search_query);
            toolResult = JSON.stringify(results.slice(0, 5));
          } else if (toolCall.function.name === 'read_page') {
            console.log(`[Agent] Running read_page for: ${args.url}`);
            const data = await scrapeWithPlaywright(args.url);
            // truncate content to save tokens
            toolResult = data.content.substring(0, 10000); 
          }
        } catch (e) {
          toolResult = `Error running tool: ${e.message}`;
        }
        messages.push({
          tool_call_id: toolCall.id,
          role: "tool",
          name: toolCall.function.name,
          content: toolResult,
        });
      }
    } else {
      // No more tool calls, we have the final answer. 
      // If we want to stream the final answer back to Vercel, we can just return the text, 
      // or we can request a final streaming response.
      return responseMessage.content;
    }
  }
  
  return "Agent reached maximum tool iterations without finding a final answer.";
}

module.exports = { runAgenticSearch };
