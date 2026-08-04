async function searchFirecrawl(query, apiKey) {
  const key = apiKey || process.env.FIRECRAWL_API_KEY || 'fc-8e1e7eaf4d5b4102be4fe88c62c72872';
  
  const response = await fetch("https://api.firecrawl.dev/v2/search", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: query,
      limit: 5,
      scrapeOptions: {
        onlyMainContent: true,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    // Fallback to v1 if v2 returns non-200
    const v1Res = await fetch("https://api.firecrawl.dev/v1/search", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: query,
        limit: 5,
        scrapeOptions: {
          onlyMainContent: true,
        },
      }),
    });

    if (!v1Res.ok) {
      throw new Error(`Firecrawl API failure (${response.status}): ${errorText}`);
    }

    const v1Data = await v1Res.json();
    return v1Data.data || v1Data.web || [];
  }

  const data = await response.json();
  return data.data?.web || data.data || [];
}

module.exports = { searchFirecrawl };
