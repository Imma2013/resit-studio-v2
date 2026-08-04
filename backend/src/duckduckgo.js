async function searchDuckDuckGoMcp(query) {
  const endpoint = process.env.DDG_MCP_SEARCH_URL;
  if (!endpoint) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
      signal: controller.signal,
    });
    if (!response.ok) return [];

    const payload = await response.json();
    const results = Array.isArray(payload.results) ? payload.results : [];
    return results.slice(0, 8).filter(result => result.url).map(result => ({
      title: result.title || 'Untitled',
      url: result.url,
      content: result.content || result.snippet || '',
      engine: 'duckduckgo-mcp',
    }));
  } catch (error) {
    console.warn('DuckDuckGo MCP fallback failed:', error.message);
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { searchDuckDuckGoMcp };
