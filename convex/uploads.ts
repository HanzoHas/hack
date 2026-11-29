import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

export const log = mutation({
  args: {
    datasetType: v.string(),
    filename: v.string(),
    rowCount: v.number(),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert('datasetUploads', {
      datasetType: args.datasetType,
      filename: args.filename,
      rowCount: args.rowCount,
      uploadedAt: Date.now(),
      status: args.status,
    });
    return null;
  },
});

export const listRecent = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query('datasetUploads').collect();
    rows.sort((a, b) => b.uploadedAt - a.uploadedAt);
    return rows.slice(0, 20);
  },
});
