import type { CountryRecord } from '../../data/types';
import { iso3Lookup } from '../geo/iso3';

export interface IndicatorRowInput {
  entity: string;
  code: string;
  isCountry: boolean;
  year: number;
  outOfSchoolTotal?: number | null;
  learningAdjustedYears?: number | null;
  primaryNetEnrolMale?: number | null;
  primaryNetEnrolFemale?: number | null;
  secondaryNetEnrolMale?: number | null;
  secondaryNetEnrolFemale?: number | null;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function mean(values: number[]): number | undefined {
  if (values.length === 0) return undefined;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function toCountryRecords(rows: IndicatorRowInput[]): CountryRecord[] {
  const withTotals = rows
    .map((r) => r.outOfSchoolTotal)
    .filter((v): v is number => v != null && Number.isFinite(v));
  const maxOos = withTotals.length > 0 ? Math.max(...withTotals) : 0;

  const results: CountryRecord[] = [];

  for (const row of rows) {
    const geo = iso3Lookup(row.code);
    if (!geo) continue;

    const enrol = mean(
      [
        row.primaryNetEnrolMale,
        row.primaryNetEnrolFemale,
        row.secondaryNetEnrolMale,
        row.secondaryNetEnrolFemale,
      ].filter((v): v is number => v != null && Number.isFinite(v))
    );

    let riskScore = 0;
    if (row.outOfSchoolTotal != null && maxOos > 0) {
      riskScore = clamp((row.outOfSchoolTotal / maxOos) * 100, 0, 100);
    } else if (enrol != null) {
      riskScore = clamp(100 - enrol, 0, 100);
    }

    const performanceIndex =
      row.learningAdjustedYears != null
        ? clamp(row.learningAdjustedYears * 10, 0, 100)
        : 0;

    results.push({
      code: row.code.toUpperCase(),
      name: row.entity,
      lat: geo.lat,
      lon: geo.lon,
      schoolsCount: 0,
      studentsMonitored: 0,
      retentionEst: 0,
      flaggedCount: 0,
      resourceAvailability: 0,
      activeRequests: 0,
      reusableMaterials: 0,
      activeInterventions: 0,
      sustainabilityCoverage: 0,
      attendanceRate: enrol ?? 0,
      performanceIndex,
      shortagesCount: 0,
      riskScore,
    });
  }

  return results;
}

export function enabledLayersForData(args: {
  countries: CountryRecord[];
  schoolsCount: number;
}): Set<string> {
  const enabled = new Set<string>();
  const { countries, schoolsCount } = args;

  if (countries.some((c) => c.riskScore > 0)) enabled.add('dropout_risk');
  if (countries.some((c) => c.performanceIndex > 0)) enabled.add('performance');
  if (countries.some((c) => c.attendanceRate > 0)) enabled.add('attendance');

  if (schoolsCount > 0) {
    enabled.add('resource_availability');
    enabled.add('reusable_materials');
    enabled.add('resource_shortages');
    enabled.add('intervention_coverage');
    enabled.add('sustainability_coverage');
  }

  return enabled;
}
