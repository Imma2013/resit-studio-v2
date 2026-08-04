# Alpine — The Quote-First AI Search Engine

Alpine is an ultra-clean AI search engine engineered to eliminate AI hallucinations by grounding every answer in **verbatim quotations** and structured insights. Alpine merges the analytical depth and source chip layout of **Perplexity & Claude** with the human-first editorial quote design of **Owaves** and **Lenny's Newsletter**.

## Key Features

- **Quote-First Synthesis**: Prominent blockquotes with vertical orange accent bars, speaker attributions, and exact source text.
- **Firecrawl Web Retrieval**: Exclusive search & scraping powered by the Firecrawl API.
- **OpenRouter AI Engine**: Primary model `openai/gpt-oss-20b:free` (with `google/gemma-4-26b-a4b-it:free` alternative).
- **ChatGPT-Style UX**: Clean search bar input, model selector, API key drawer, and instant streaming responses.

## Architecture & Tech Stack

- **Frontend**: Next.js 14 App Router, Tailwind CSS, TypeScript (Deployed on Vercel)
- **Backend Service**: Node.js Express API & Agent (Deployed on Render)
- **Search Retrieval**: Firecrawl API (`/v2/search`)
- **Database**: Convex DB (`convex/`)
- **Authentication**: Firebase Auth
- **AI Models**: OpenRouter API (`openai/gpt-oss-20b:free` & `google/gemma-4-26b-a4b-it:free`)
