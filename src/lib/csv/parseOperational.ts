import type { MaterialInventoryItem, PlannerMilestone, RedistributionMatch, ResourceRequestRecord, SchoolRecord, StudentCohortRecord, InterventionCaseRecord } from '../../data/types';

type Row = Record<string, string>;
const required: Record<string, string[]> = {
  schools: ['id', 'name', 'country', 'region', 'lat', 'lon'],
  student_cohorts: ['id', 'anonymizedCode', 'schoolId', 'country'],
  intervention_cases: ['id', 'title', 'schoolId', 'country', 'status'],
  material_inventory: ['id', 'item', 'category', 'schoolId', 'country'],
  redistribution_matches: ['id', 'material', 'fromSchool', 'toSchool', 'status'],
  resource_requests: ['id', 'schoolId', 'country', 'itemNeeded', 'matchedStatus'],
  planner_milestones: ['id', 'title', 'country', 'dueDate', 'completed'],
};

function csv(text: string): Row[] {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) throw new Error('CSV must include a header row and at least one data row');
  const split = (line: string) => line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
  const headers = split(lines[0]).map((h) => h.replace(/^\uFEFF/, ''));
  return lines.slice(1).map((line) => Object.fromEntries(split(line).map((v, i) => [headers[i], v])));
}
function rows(text: string, type: keyof typeof required): Row[] {
  const result = csv(text); const headers = Object.keys(result[0] ?? {});
  const missing = required[type].filter((h) => !headers.includes(h));
  if (missing.length) throw new Error(`CSV missing required columns: ${missing.join(', ')}`);
  return result;
}
const n = (v: string | undefined) => Number(v ?? 0);
const b = (v: string | undefined) => ['true', '1', 'yes'].includes((v ?? '').toLowerCase());
const id = (r: Row) => r.id;

export function parseSchoolsCsv(text: string): (SchoolRecord & { externalId: string })[] { return rows(text, 'schools').map((r) => ({ externalId: id(r), id: id(r), name: r.name, country: r.country, region: r.region, lat: n(r.lat), lon: n(r.lon), students: n(r.students), attendance: n(r.attendance), performance: n(r.performance), resourceAvailability: n(r.resourceAvailability), sustainabilityCoverage: n(r.sustainabilityCoverage), risk: (r.risk || 'low') as SchoolRecord['risk'], materials: n(r.materials), shortages: r.shortages || 'None reported', interventions: n(r.interventions) })); }
export function parseStudentCohortsCsv(text: string): (StudentCohortRecord & { externalId: string })[] { return rows(text, 'student_cohorts').map((r) => ({ externalId: id(r), id: id(r), anonymizedCode: r.anonymizedCode, schoolId: r.schoolId, schoolName: r.schoolName || '', country: r.country, grade: r.grade || '', attendance: n(r.attendance), academicTrend: r.academicTrend || '', risk: (r.risk || 'low') as StudentCohortRecord['risk'], primaryFactor: r.primaryFactor || '', counselor: r.counselor || '', caseId: r.caseId || null })); }
export function parseInterventionCasesCsv(text: string): (InterventionCaseRecord & { externalId: string })[] { return rows(text, 'intervention_cases').map((r) => ({ externalId: id(r), id: id(r), title: r.title, schoolId: r.schoolId, schoolName: r.schoolName || '', country: r.country, studentsAffected: n(r.studentsAffected), priority: (r.priority || 'low') as InterventionCaseRecord['priority'], status: r.status as InterventionCaseRecord['status'], lead: r.lead || '', updatedAt: r.updatedAt || '', summary: r.summary || '' })); }
export function parseMaterialInventoryCsv(text: string): (MaterialInventoryItem & { externalId: string })[] { return rows(text, 'material_inventory').map((r) => ({ externalId: id(r), id: id(r), item: r.item, category: r.category as MaterialInventoryItem['category'], schoolId: r.schoolId, schoolName: r.schoolName || '', country: r.country, quantity: n(r.quantity), condition: r.condition as MaterialInventoryItem['condition'], status: r.status as MaterialInventoryItem['status'] })); }
export function parseRedistributionMatchesCsv(text: string): (RedistributionMatch & { externalId: string })[] { return rows(text, 'redistribution_matches').map((r) => ({ externalId: id(r), id: id(r), material: r.material, quantity: n(r.quantity), fromSchool: r.fromSchool, fromCountry: r.fromCountry || '', toSchool: r.toSchool, toCountry: r.toCountry || '', fitScore: n(r.fitScore), estimatedSavingsUsd: n(r.estimatedSavingsUsd), co2AvoidedKg: n(r.co2AvoidedKg), status: r.status as RedistributionMatch['status'] })); }
export function parseResourceRequestsCsv(text: string): (ResourceRequestRecord & { externalId: string })[] { return rows(text, 'resource_requests').map((r) => ({ externalId: id(r), id: id(r), schoolId: r.schoolId, schoolName: r.schoolName || '', country: r.country, itemNeeded: r.itemNeeded, quantity: n(r.quantity), urgency: (r.urgency || 'low') as ResourceRequestRecord['urgency'], requestedOn: r.requestedOn || '', matchedStatus: r.matchedStatus as ResourceRequestRecord['matchedStatus'] })); }
export function parsePlannerMilestonesCsv(text: string): (PlannerMilestone & { externalId: string })[] { return rows(text, 'planner_milestones').map((r) => ({ externalId: id(r), id: id(r), title: r.title, country: r.country, dueDate: r.dueDate, owner: r.owner || '', category: (r.category || 'Counseling') as PlannerMilestone['category'], completed: b(r.completed) })); }

export const operationalParsers = { schools: parseSchoolsCsv, student_cohorts: parseStudentCohortsCsv, intervention_cases: parseInterventionCasesCsv, material_inventory: parseMaterialInventoryCsv, redistribution_matches: parseRedistributionMatchesCsv, resource_requests: parseResourceRequestsCsv, planner_milestones: parsePlannerMilestonesCsv };
