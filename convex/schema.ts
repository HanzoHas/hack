import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const riskLevel = v.union(v.literal('high'), v.literal('medium'), v.literal('low'));

export default defineSchema({
  countryIndicators: defineTable({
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
  })
    .index('by_code', ['code'])
    .index('by_year', ['year'])
    .index('by_code_year', ['code', 'year']),

  schools: defineTable({
    externalId: v.string(),
    name: v.string(),
    country: v.string(),
    region: v.string(),
    lat: v.number(),
    lon: v.number(),
    students: v.number(),
    attendance: v.number(),
    performance: v.number(),
    resourceAvailability: v.number(),
    sustainabilityCoverage: v.number(),
    risk: riskLevel,
    materials: v.number(),
    shortages: v.string(),
    interventions: v.number(),
  }).index('by_country', ['country']),

  studentCohorts: defineTable({
    externalId: v.string(),
    anonymizedCode: v.string(),
    schoolId: v.string(),
    schoolName: v.string(),
    country: v.string(),
    grade: v.string(),
    attendance: v.number(),
    academicTrend: v.string(),
    risk: riskLevel,
    primaryFactor: v.string(),
    counselor: v.string(),
    caseId: v.union(v.string(), v.null()),
  }),

  interventionCases: defineTable({
    externalId: v.string(),
    title: v.string(),
    schoolId: v.string(),
    schoolName: v.string(),
    country: v.string(),
    studentsAffected: v.number(),
    priority: riskLevel,
    status: v.union(
      v.literal('In Progress'),
      v.literal('Under Review'),
      v.literal('Resolved')
    ),
    lead: v.string(),
    updatedAt: v.string(),
    summary: v.string(),
  }),

  materialInventory: defineTable({
    externalId: v.string(),
    item: v.string(),
    category: v.union(
      v.literal('Textbooks'),
      v.literal('Devices'),
      v.literal('Lab Kits'),
      v.literal('Projectors'),
      v.literal('Workbooks')
    ),
    schoolId: v.string(),
    schoolName: v.string(),
    country: v.string(),
    quantity: v.number(),
    condition: v.union(
      v.literal('Grade A'),
      v.literal('Refurbished'),
      v.literal('Grade B')
    ),
    status: v.union(
      v.literal('Ready for Match'),
      v.literal('Reserved'),
      v.literal('Dispatched')
    ),
  }),

  redistributionMatches: defineTable({
    externalId: v.string(),
    material: v.string(),
    quantity: v.number(),
    fromSchool: v.string(),
    fromCountry: v.string(),
    toSchool: v.string(),
    toCountry: v.string(),
    fitScore: v.number(),
    estimatedSavingsUsd: v.number(),
    co2AvoidedKg: v.number(),
    status: v.union(
      v.literal('Proposed'),
      v.literal('In Transit'),
      v.literal('Confirmed')
    ),
  }),

  resourceRequests: defineTable({
    externalId: v.string(),
    schoolId: v.string(),
    schoolName: v.string(),
    country: v.string(),
    itemNeeded: v.string(),
    quantity: v.number(),
    urgency: riskLevel,
    requestedOn: v.string(),
    matchedStatus: v.union(
      v.literal('Unmatched'),
      v.literal('Match Found'),
      v.literal('Fulfilled')
    ),
  }),

  plannerMilestones: defineTable({
    externalId: v.string(),
    title: v.string(),
    country: v.string(),
    dueDate: v.string(),
    owner: v.string(),
    category: v.union(
      v.literal('Counseling'),
      v.literal('Logistics'),
      v.literal('Audit')
    ),
    completed: v.boolean(),
  }),

  notifications: defineTable({
    externalId: v.string(),
    title: v.string(),
    detail: v.string(),
    tone: v.union(
      v.literal('error'),
      v.literal('secondary'),
      v.literal('tertiary'),
      v.literal('warning')
    ),
    targetView: v.string(),
    targetSchoolId: v.optional(v.string()),
    read: v.boolean(),
    timestamp: v.string(),
  }),

  teamMembers: defineTable({
    externalId: v.string(),
    name: v.string(),
    email: v.string(),
    role: v.string(),
    region: v.string(),
    active: v.boolean(),
  }),

  datasetUploads: defineTable({
    datasetType: v.string(),
    filename: v.string(),
    rowCount: v.number(),
    uploadedAt: v.number(),
    status: v.string(),
  }),
});
