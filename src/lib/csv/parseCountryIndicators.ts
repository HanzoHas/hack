export interface CountryIndicatorInsert {
  entity: string;
  code: string;
  isCountry: boolean;
  year: number;
  outOfSchoolMale?: number;
  outOfSchoolFemale?: number;
  outOfSchoolTotal?: number;
  learningAdjustedYears?: number;
  pctNoFormalEducation?: number;
  pctSomeFormalEducation?: number;
  primaryNetEnrolMale?: number;
  primaryNetEnrolFemale?: number;
  secondaryNetEnrolMale?: number;
  secondaryNetEnrolFemale?: number;
  tertiaryGrossEnrolMale?: number;
  tertiaryGrossEnrolFemale?: number;
  uploadedAt: number;
}

const FIELD_ALIASES: Record<string, keyof CountryIndicatorInsert | 'skip'> = {
  entity: 'entity',
  code: 'code',
  is_country: 'isCountry',
  year: 'year',
  out_of_school_male: 'outOfSchoolMale',
  out_of_school_female: 'outOfSchoolFemale',
  out_of_school_total: 'outOfSchoolTotal',
  'out-of-school children, adolescents and youth of primary and secondary school age, male (number)':
    'outOfSchoolMale',
  'out-of-school children, adolescents and youth of primary and secondary school age, female (number)':
    'outOfSchoolFemale',
  learning_adjusted_years_school: 'learningAdjustedYears',
  'learning-adjusted years of school': 'learningAdjustedYears',
  pct_no_formal_education: 'pctNoFormalEducation',
  'share of population with no formal education, 1820-2020': 'pctNoFormalEducation',
  pct_some_formal_education: 'pctSomeFormalEducation',
  'share of population with some formal education, 1820-2020': 'pctSomeFormalEducation',
  primary_net_enrol_male: 'primaryNetEnrolMale',
  primary_net_enrol_female: 'primaryNetEnrolFemale',
  secondary_net_enrol_male: 'secondaryNetEnrolMale',
  secondary_net_enrol_female: 'secondaryNetEnrolFemale',
  tertiary_gross_enrol_male: 'tertiaryGrossEnrolMale',
  tertiary_gross_enrol_female: 'tertiaryGrossEnrolFemale',
  'combined total net enrolment rate, primary, male': 'primaryNetEnrolMale',
  'combined total net enrolment rate, primary, female': 'primaryNetEnrolFemale',
  'combined total net enrolment rate, secondary, male': 'secondaryNetEnrolMale',
  'combined total net enrolment rate, secondary, female': 'secondaryNetEnrolFemale',
  'combined gross enrolment ratio for tertiary education, male': 'tertiaryGrossEnrolMale',
  'combined gross enrolment ratio for tertiary education, female': 'tertiaryGrossEnrolFemale',
};

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === ',') {
      row.push(cell);
      cell = '';
      continue;
    }
    if (ch === '\n') {
      row.push(cell);
      cell = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      continue;
    }
    if (ch === '\r') continue;
    cell += ch;
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
  }
  return rows;
}

function normalizeHeader(h: string): string {
  return h.trim().replace(/^\uFEFF/, '').toLowerCase();
}

function parseBool(raw: string): boolean {
  const v = raw.trim().toLowerCase();
  if (v === 'true' || v === '1' || v === 'yes') return true;
  if (v === 'false' || v === '0' || v === 'no') return false;
  return true;
}

function parseOptionalNumber(raw: string): number | undefined {
  const t = raw.trim();
  if (t === '') return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

export function parseCountryIndicatorsCsv(text: string): CountryIndicatorInsert[] {
  const table = parseCsv(text);
  if (table.length < 2) {
    throw new Error('CSV must include a header row and at least one data row');
  }

  const headers = table[0].map(normalizeHeader);
  const hasCode = headers.includes('code');
  const hasYear = headers.includes('year');
  if (!hasCode || !hasYear) {
    throw new Error('CSV missing required Code or Year columns');
  }

  const uploadedAt = Date.now();
  const results: CountryIndicatorInsert[] = [];

  for (let r = 1; r < table.length; r++) {
    const cells = table[r];
    const draft: Partial<CountryIndicatorInsert> = { uploadedAt };

    for (let c = 0; c < headers.length; c++) {
      const header = headers[c];
      const raw = cells[c] ?? '';
      const field = FIELD_ALIASES[header];
      if (!field || field === 'skip') continue;

      if (field === 'entity' || field === 'code') {
        draft[field] = raw.trim();
      } else if (field === 'isCountry') {
        draft.isCountry = parseBool(raw);
      } else if (field === 'year') {
        const y = parseOptionalNumber(raw);
        if (y !== undefined) draft.year = y;
      } else {
        const n = parseOptionalNumber(raw);
        if (n !== undefined) (draft as Record<string, unknown>)[field] = n;
      }
    }

    if (draft.isCountry === undefined) draft.isCountry = true;
    if (!draft.isCountry) continue;
    if (!draft.code || draft.year === undefined) continue;

    results.push({
      entity: draft.entity ?? draft.code,
      code: draft.code,
      isCountry: true,
      year: draft.year,
      outOfSchoolMale: draft.outOfSchoolMale,
      outOfSchoolFemale: draft.outOfSchoolFemale,
      outOfSchoolTotal: draft.outOfSchoolTotal,
      learningAdjustedYears: draft.learningAdjustedYears,
      pctNoFormalEducation: draft.pctNoFormalEducation,
      pctSomeFormalEducation: draft.pctSomeFormalEducation,
      primaryNetEnrolMale: draft.primaryNetEnrolMale,
      primaryNetEnrolFemale: draft.primaryNetEnrolFemale,
      secondaryNetEnrolMale: draft.secondaryNetEnrolMale,
      secondaryNetEnrolFemale: draft.secondaryNetEnrolFemale,
      tertiaryGrossEnrolMale: draft.tertiaryGrossEnrolMale,
      tertiaryGrossEnrolFemale: draft.tertiaryGrossEnrolFemale,
      uploadedAt,
    });
  }

  return results;
}
