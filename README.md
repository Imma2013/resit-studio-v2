# Quill — The Quote-First AI Search Engine

Quill is an ultra-clean AI search engine engineered to eliminate AI hallucinations by grounding every answer in **human-verified verbatim quotations**, styled after **Owaves** editorial layout and powered by **Vane / Google AI Mode** source link integration.

## Architecture & Tech Stack

- **Frontend (Vercel)**: Next.js 14 App Router, Tailwind CSS, TypeScript
- **Backend Service (Render)**: Node.js Express API, SearXNG search broker, Cheerio web scraper
- **Database**: Convex DB (`convex/`)
- **Authentication**: Firebase Auth
- **AI Streaming Models**: OpenRouter (`google/gemma-4-26b-a4b-it:free` + `openai/gpt-oss-20b:free` fallback)

## Deployments

- **Frontend**: Hosted on Vercel
- **Backend API**: Hosted on Render
