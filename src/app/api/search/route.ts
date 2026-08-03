import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { query, openRouterKey, model } = body;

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

    const backendUrl = process.env.BACKEND_URL || 'http://localhost:10000';
    
    // Proxy the request to the Render Backend Agent
    const agentResponse = await fetch(`${backendUrl}/api/agent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        openRouterKey: apiKey,
        model
      }),
    });

    if (!agentResponse.ok) {
      const errText = await agentResponse.text();
      console.error(`[Quill Proxy] Backend error: ${errText}`);
      return new Response(JSON.stringify({ error: `Backend agent failed: ${errText}` }), { status: 500 });
    }

    // Stream the backend response directly back to the client
    return new Response(agentResponse.body, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });

  } catch (err) {
    console.error('[Quill Proxy] Unhandled error:', (err as Error).message);
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500 });
  }
}
