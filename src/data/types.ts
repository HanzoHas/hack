export type CountryCode = string;
export type RiskLevel = 'high' | 'medium' | 'low';
export type LayerKey =
  | 'dropout_risk'
  | 'attendance'
  | 'performance'
  | 'resource_availability'
  | 'reusable_materials'
  | 'resource_shortages'
  | 'intervention_coverage'
  | 'sustainability_coverage';

export type NavSectionId =
  | 'global-intelligence'
  | 'education-insights'
  | 'early-warning'
  | 'student-directory'
  | 'risk-analysis'
  | 'intervention-cases'
  | 'resource-map'
  | 'materials-inventory'
  | 'resource-redistribution'
  | 'resource-requests'
  | 'intervention-planner'
  | 'retention-analytics'
  | 'data-sources'
  | 'settings';

export type OrganizationId = 'global';
export type ReportingPeriodId = 'term3' | '30d' | 'ay2026';

export type DatasetType =
  | 'country_indicators'
  | 'schools'
  | 'student_cohorts'
  | 'intervention_cases'
  | 'material_inventory'
  | 'redistribution_matches'
  | 'resource_requests'
  | 'planner_milestones';

export interface CountryRecord {
  code: CountryCode;
  name: string;
  lat: number;
  lon: number;
  schoolsCount: number;
  studentsMonitored: number;
  retentionEst: number;
  flaggedCount: number;
  resourceAvailability: number;
  activeRequests: number;
  reusableMaterials: number;
  activeInterventions: number;
  sustainabilityCoverage: number;
  attendanceRate: number;
  performanceIndex: number;
  shortagesCount: number;
  riskScore: number;
}

export interface SchoolRecord {
  id: string;
  name: string;
  country: CountryCode;
  region: string;
  lat: number;
  lon: number;
  students: number;
  attendance: number;
  performance: number;
  resourceAvailability: number;
  sustainabilityCoverage: number;
  risk: RiskLevel;
  materials: number;
  shortages: string;
  interventions: number;
}

export interface StudentCohortRecord {
  id: string;
  anonymizedCode: string;
  schoolId: string;
  schoolName: string;
  country: CountryCode;
  grade: string;
  attendance: number;
  academicTrend: string;
  risk: RiskLevel;
  primaryFactor: string;
  counselor: string;
  caseId: string | null;
}

export interface InterventionCaseRecord {
  id: string;
  title: string;
  schoolId: string;
  schoolName: string;
  country: CountryCode;
  studentsAffected: number;
  priority: RiskLevel;
  status: 'In Progress' | 'Under Review' | 'Resolved';
  lead: string;
  updatedAt: string;
  summary: string;
}

export interface MaterialInventoryItem {
  id: string;
  item: string;
  category: 'Textbooks' | 'Devices' | 'Lab Kits' | 'Projectors' | 'Workbooks';
  schoolId: string;
  schoolName: string;
  country: CountryCode;
  quantity: number;
  condition: 'Grade A' | 'Refurbished' | 'Grade B';
  status: 'Ready for Match' | 'Reserved' | 'Dispatched';
}

export interface RedistributionMatch {
  id: string;
  material: string;
  quantity: number;
  fromSchool: string;
  fromCountry: CountryCode;
  toSchool: string;
  toCountry: CountryCode;
  fitScore: number;
  estimatedSavingsUsd: number;
  co2AvoidedKg: number;
  status: 'Proposed' | 'In Transit' | 'Confirmed';
}

export interface ResourceRequestRecord {
  id: string;
  schoolId: string;
  schoolName: string;
  country: CountryCode;
  itemNeeded: string;
  quantity: number;
  urgency: RiskLevel;
  requestedOn: string;
  matchedStatus: 'Unmatched' | 'Match Found' | 'Fulfilled';
}

export interface PlannerMilestone {
  id: string;
  title: string;
  country: CountryCode;
  dueDate: string;
  owner: string;
  category: 'Counseling' | 'Logistics' | 'Audit';
  completed: boolean;
}

export interface NotificationAlert {
  id: string;
  title: string;
  detail: string;
  tone: 'error' | 'secondary' | 'tertiary' | 'warning';
  targetView: NavSectionId;
  targetSchoolId?: string;
  read: boolean;
  timestamp: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  region: string;
  active: boolean;
}

export const ORGANIZATIONS: {
  id: OrganizationId;
  label: string;
  countryFilter: CountryCode | 'all';
}[] = [
  { id: 'global', label: 'Global Education Alliance', countryFilter: 'all' },
];

export const REPORTING_PERIODS: {
  id: ReportingPeriodId;
  label: string;
  attendanceDelta: string;
  riskDelta: string;
  recoveredMultiplier: number;
}[] = [
  {
    id: 'term3',
    label: 'Term 3 · 2026',
    attendanceDelta: '+4.2% vs prior term',
    riskDelta: '-6.8% vs prior term',
    recoveredMultiplier: 1,
  },
  {
    id: '30d',
    label: 'Last 30 Days',
    attendanceDelta: '+1.6% vs prior 30d',
    riskDelta: '-2.4% vs prior 30d',
    recoveredMultiplier: 0.28,
  },
  {
    id: 'ay2026',
    label: 'Academic Year 2026',
    attendanceDelta: '+6.1% YoY',
    riskDelta: '-11.2% YoY',
    recoveredMultiplier: 1.42,
  },
];

export const LAYER_META: Record<
  LayerKey,
  {
    title: string;
    selectLabel: string;
    legend: { colorClass: string; label: string }[];
  }
> = {
  dropout_risk: {
    title: 'Student Dropout Risk',
    selectLabel: '1. Student dropout risk',
    legend: [
      { colorClass: 'bg-[#EF4444]', label: 'High (>15%)' },
      { colorClass: 'bg-[#F59E0B]', label: 'Medium (8–15%)' },
      { colorClass: 'bg-[#10B981]', label: 'Low (<8%)' },
    ],
  },
  attendance: {
    title: 'School Attendance Rate',
    selectLabel: '2. School attendance',
    legend: [
      { colorClass: 'bg-[#10B981]', label: 'Strong (>92%)' },
      { colorClass: 'bg-[#06B6D4]', label: 'Moderate (86–92%)' },
      { colorClass: 'bg-[#F59E0B]', label: 'Declining (<86%)' },
    ],
  },
  performance: {
    title: 'Educational Performance',
    selectLabel: '3. Educational performance',
    legend: [
      { colorClass: 'bg-[#10B981]', label: 'High Index (>82)' },
      { colorClass: 'bg-[#06B6D4]', label: 'On Track (75–82)' },
      { colorClass: 'bg-[#F59E0B]', label: 'Support Needed (<75)' },
    ],
  },
  resource_availability: {
    title: 'School Resource Availability',
    selectLabel: '4. School resource availability',
    legend: [
      { colorClass: 'bg-[#06B6D4]', label: 'Well Stocked (>80%)' },
      { colorClass: 'bg-[#F59E0B]', label: 'Constrained (65–80%)' },
      { colorClass: 'bg-[#EF4444]', label: 'Critical (<65%)' },
    ],
  },
  reusable_materials: {
    title: 'Reusable Educational Materials',
    selectLabel: '5. Reusable educational materials',
    legend: [
      { colorClass: 'bg-[#06B6D4]', label: 'Surplus Hub (>600 items)' },
      { colorClass: 'bg-[#10B981]', label: 'Available (250–600)' },
      { colorClass: 'bg-[#F59E0B]', label: 'Low Stock (<250)' },
    ],
  },
  resource_shortages: {
    title: 'Active Resource Shortages',
    selectLabel: '6. Resource shortages',
    legend: [
      { colorClass: 'bg-[#EF4444]', label: 'Urgent Shortage' },
      { colorClass: 'bg-[#F59E0B]', label: 'Partial Shortage' },
      { colorClass: 'bg-[#10B981]', label: 'Balanced' },
    ],
  },
  intervention_coverage: {
    title: 'Intervention Coverage',
    selectLabel: '7. Intervention coverage',
    legend: [
      { colorClass: 'bg-[#06B6D4]', label: 'Active Cases (2+)' },
      { colorClass: 'bg-[#10B981]', label: '1 Active Case' },
      { colorClass: 'bg-[#64748B]', label: 'Monitoring Only' },
    ],
  },
  sustainability_coverage: {
    title: 'Sustainability Education Coverage',
    selectLabel: '8. Sustainability education coverage',
    legend: [
      { colorClass: 'bg-[#10B981]', label: 'High (>75%)' },
      { colorClass: 'bg-[#06B6D4]', label: 'Developing (60–75%)' },
    ],
  },
};

export const EMPTY_DATASET_COPY = 'No data yet — upload a dataset in Settings.';
