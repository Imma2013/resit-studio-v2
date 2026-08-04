export interface FirecrawlSearchResult {
  title: string;
  url: string;
  markdown?: string;
  description?: string;
  snippet?: string;
}

export async function searchWithFirecrawl(query: string, apiKey?: string): Promise<FirecrawlSearchResult[]> {
  const key = apiKey || process.env.FIRECRAWL_API_KEY;
  if (!key) {
    throw new Error("FIRECRAWL_API_KEY is missing");
  }

  const response = await fetch("https://api.firecrawl.dev/v2/search", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      limit: 5,
      scrapeOptions: {
        onlyMainContent: true,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    // Try v1 fallback if v2 fails
    const v1Res = await fetch("https://api.firecrawl.dev/v1/search", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        limit: 5,
        scrapeOptions: {
          onlyMainContent: true,
        },
      }),
    });

    if (!v1Res.ok) {
      throw new Error(`Firecrawl API error (${response.status}): ${errorText}`);
    }

    const v1Data = await v1Res.json();
    const items = v1Data.data || v1Data.web || [];
    return items.map((item: any) => ({
      title: item.title || item.metadata?.title || 'Source Page',
      url: item.url || item.metadata?.sourceURL || '',
      markdown: item.markdown || item.description || item.snippet || '',
      description: item.description || item.snippet || '',
    }));
  }

  const data = await response.json();
  const webItems = data.data?.web || data.data || [];
  
  return webItems.map((item: any) => ({
    title: item.title || item.metadata?.title || 'Source Page',
    url: item.url || item.metadata?.sourceURL || '',
    markdown: item.markdown || item.description || item.snippet || '',
    description: item.description || item.snippet || '',
  }));
}
