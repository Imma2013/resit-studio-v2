import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const saveSearch = mutation({
  args: {
    userId: v.optional(v.string()),
    query: v.string(),
    answerMarkdown: v.string(),
    sources: v.array(
      v.object({
        title: v.string(),
        url: v.string(),
        domain: v.string(),
        quoteCount: v.number(),
        snippet: v.optional(v.string()),
      })
    ),
    quotes: v.array(
      v.object({
        sourceUrl: v.string(),
        authorOrPublisher: v.string(),
        verbatimQuote: v.string(),
        qualityScore: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("searches", {
      ...args,
      createdAt: Date.now(),
    });
    return id;
  },
});

export const getRecentSearches = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 10;
    return await ctx.db
      .query("searches")
      .order("desc")
      .take(limit);
  },
});

export const getSearchById = query({
  args: { id: v.id("searches") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});
