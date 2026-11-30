import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

const risk = v.union(v.literal('high'), v.literal('medium'), v.literal('low'));
const school = v.object({ externalId: v.string(), name: v.string(), country: v.string(), region: v.string(), lat: v.number(), lon: v.number(), students: v.number(), attendance: v.number(), performance: v.number(), resourceAvailability: v.number(), sustainabilityCoverage: v.number(), risk, materials: v.number(), shortages: v.string(), interventions: v.number() });
const cohort = v.object({ externalId: v.string(), anonymizedCode: v.string(), schoolId: v.string(), schoolName: v.string(), country: v.string(), grade: v.string(), attendance: v.number(), academicTrend: v.string(), risk, primaryFactor: v.string(), counselor: v.string(), caseId: v.union(v.string(), v.null()) });
const interventionCase = v.object({ externalId: v.string(), title: v.string(), schoolId: v.string(), schoolName: v.string(), country: v.string(), studentsAffected: v.number(), priority: risk, status: v.union(v.literal('In Progress'), v.literal('Under Review'), v.literal('Resolved')), lead: v.string(), updatedAt: v.string(), summary: v.string() });
const inventory = v.object({ externalId: v.string(), item: v.string(), category: v.union(v.literal('Textbooks'), v.literal('Devices'), v.literal('Lab Kits'), v.literal('Projectors'), v.literal('Workbooks')), schoolId: v.string(), schoolName: v.string(), country: v.string(), quantity: v.number(), condition: v.union(v.literal('Grade A'), v.literal('Refurbished'), v.literal('Grade B')), status: v.union(v.literal('Ready for Match'), v.literal('Reserved'), v.literal('Dispatched')) });
const match = v.object({ externalId: v.string(), material: v.string(), quantity: v.number(), fromSchool: v.string(), fromCountry: v.string(), toSchool: v.string(), toCountry: v.string(), fitScore: v.number(), estimatedSavingsUsd: v.number(), co2AvoidedKg: v.number(), status: v.union(v.literal('Proposed'), v.literal('In Transit'), v.literal('Confirmed')) });
const request = v.object({ externalId: v.string(), schoolId: v.string(), schoolName: v.string(), country: v.string(), itemNeeded: v.string(), quantity: v.number(), urgency: risk, requestedOn: v.string(), matchedStatus: v.union(v.literal('Unmatched'), v.literal('Match Found'), v.literal('Fulfilled')) });
const milestone = v.object({ externalId: v.string(), title: v.string(), country: v.string(), dueDate: v.string(), owner: v.string(), category: v.union(v.literal('Counseling'), v.literal('Logistics'), v.literal('Audit')), completed: v.boolean() });

export const listSchools = query({ args: {}, handler: (ctx) => ctx.db.query('schools').collect() });
export const listStudentCohorts = query({ args: {}, handler: (ctx) => ctx.db.query('studentCohorts').collect() });
export const listInterventionCases = query({ args: {}, handler: (ctx) => ctx.db.query('interventionCases').collect() });
export const listMaterialInventory = query({ args: {}, handler: (ctx) => ctx.db.query('materialInventory').collect() });
export const listRedistributionMatches = query({ args: {}, handler: (ctx) => ctx.db.query('redistributionMatches').collect() });
export const listResourceRequests = query({ args: {}, handler: (ctx) => ctx.db.query('resourceRequests').collect() });
export const listPlannerMilestones = query({ args: {}, handler: (ctx) => ctx.db.query('plannerMilestones').collect() });
export const listNotifications = query({ args: {}, handler: (ctx) => ctx.db.query('notifications').collect() });
export const listTeamMembers = query({ args: {}, handler: (ctx) => ctx.db.query('teamMembers').collect() });

async function clear<T extends { _id: any }>(ctx: any, table: string) {
  const rows = await ctx.db.query(table).collect();
  for (const row of rows as T[]) await ctx.db.delete(row._id);
}

export const replaceSchools = mutation({ args: { rows: v.array(school) }, handler: async (ctx, args) => { await clear(ctx, 'schools'); for (const row of args.rows) await ctx.db.insert('schools', row); return { inserted: args.rows.length }; } });
export const replaceStudentCohorts = mutation({ args: { rows: v.array(cohort) }, handler: async (ctx, args) => { await clear(ctx, 'studentCohorts'); for (const row of args.rows) await ctx.db.insert('studentCohorts', row); return { inserted: args.rows.length }; } });
export const replaceInterventionCases = mutation({ args: { rows: v.array(interventionCase) }, handler: async (ctx, args) => { await clear(ctx, 'interventionCases'); for (const row of args.rows) await ctx.db.insert('interventionCases', row); return { inserted: args.rows.length }; } });
export const replaceMaterialInventory = mutation({ args: { rows: v.array(inventory) }, handler: async (ctx, args) => { await clear(ctx, 'materialInventory'); for (const row of args.rows) await ctx.db.insert('materialInventory', row); return { inserted: args.rows.length }; } });
export const replaceRedistributionMatches = mutation({ args: { rows: v.array(match) }, handler: async (ctx, args) => { await clear(ctx, 'redistributionMatches'); for (const row of args.rows) await ctx.db.insert('redistributionMatches', row); return { inserted: args.rows.length }; } });
export const replaceResourceRequests = mutation({ args: { rows: v.array(request) }, handler: async (ctx, args) => { await clear(ctx, 'resourceRequests'); for (const row of args.rows) await ctx.db.insert('resourceRequests', row); return { inserted: args.rows.length }; } });
export const replacePlannerMilestones = mutation({ args: { rows: v.array(milestone) }, handler: async (ctx, args) => { await clear(ctx, 'plannerMilestones'); for (const row of args.rows) await ctx.db.insert('plannerMilestones', row); return { inserted: args.rows.length }; } });

export const updateCaseStatus = mutation({ args: { id: v.id('interventionCases'), status: interventionCase.fields.status }, handler: async (ctx, args) => { await ctx.db.patch(args.id, { status: args.status, updatedAt: 'Just now' }); } });
export const advanceMatch = mutation({ args: { id: v.id('redistributionMatches') }, handler: async (ctx, args) => { const row = await ctx.db.get(args.id); if (!row) return; await ctx.db.patch(args.id, { status: row.status === 'Proposed' ? 'In Transit' : 'Confirmed' }); } });
export const fulfillRequest = mutation({ args: { id: v.id('resourceRequests') }, handler: async (ctx, args) => { await ctx.db.patch(args.id, { matchedStatus: 'Fulfilled' }); } });
export const toggleMilestone = mutation({ args: { id: v.id('plannerMilestones') }, handler: async (ctx, args) => { const row = await ctx.db.get(args.id); if (!row) return; await ctx.db.patch(args.id, { completed: !row.completed }); } });
export const markNotificationsRead = mutation({ args: {}, handler: async (ctx) => { const rows = await ctx.db.query('notifications').collect(); for (const row of rows) if (!row.read) await ctx.db.patch(row._id, { read: true }); } });
