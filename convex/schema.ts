import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    firebaseUid: v.string(),
    email: v.string(),
    displayName: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_firebaseUid", ["firebaseUid"]),

  searches: defineTable({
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
    createdAt: v.number(),
  }).index("by_createdAt", ["createdAt"]),

  bookmarks: defineTable({
    userId: v.string(),
    searchId: v.id("searches"),
    quoteText: v.string(),
    sourceUrl: v.string(),
    createdAt: v.number(),
  }).index("by_userId", ["userId"]),
});
