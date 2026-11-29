import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

const indicatorRow = v.object({
  entity: v.string(),
  code: v.string(),
  isCountry: v.boolean(),
  year: v.number(),
  outOfSchoolMale: v.optional(v.number()),
  outOfSchoolFemale: v.optional(v.number()),
  outOfSchoolTotal: v.optional(v.number()),
  learningAdjustedYears: v.optional(v.number()),
  pctNoFormalEducation: v.optional(v.number()),
  pctSomeFormalEducation: v.optional(v.number()),
  primaryNetEnrolMale: v.optional(v.number()),
  primaryNetEnrolFemale: v.optional(v.number()),
  secondaryNetEnrolMale: v.optional(v.number()),
  secondaryNetEnrolFemale: v.optional(v.number()),
  tertiaryGrossEnrolMale: v.optional(v.number()),
  tertiaryGrossEnrolFemale: v.optional(v.number()),
  uploadedAt: v.number(),
});

export const listYears = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query('countryIndicators').collect();
    const years = [...new Set(rows.map((r) => r.year))];
    years.sort((a, b) => b - a);
    return years;
  },
});

export const listByYear = query({
  args: { year: v.number() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('countryIndicators')
      .withIndex('by_year', (q) => q.eq('year', args.year))
      .collect();
  },
});

export const defaultYear = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query('countryIndicators').collect();
    if (rows.length === 0) return null;

    const byYear = new Map<number, typeof rows>();
    for (const row of rows) {
      const list = byYear.get(row.year) ?? [];
      list.push(row);
      byYear.set(row.year, list);
    }

    const years = [...byYear.keys()].sort((a, b) => b - a);
    for (const year of years) {
      const list = byYear.get(year)!;
      const hasSignal = list.some(
        (r) =>
          r.outOfSchoolTotal != null ||
          r.learningAdjustedYears != null ||
          r.primaryNetEnrolMale != null
      );
      if (hasSignal) return year;
    }
    return years[0] ?? null;
  },
});

export const clearAll = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query('countryIndicators').collect();
    for (const row of existing) {
      await ctx.db.delete(row._id);
    }
    return null;
  },
});

export const insertBatch = mutation({
  args: { rows: v.array(indicatorRow) },
  handler: async (ctx, args) => {
    for (const row of args.rows) {
      await ctx.db.insert('countryIndicators', row);
    }
    return { inserted: args.rows.length };
  },
});
