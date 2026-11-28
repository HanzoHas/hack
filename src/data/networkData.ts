export type CountryCode = 'KE' | 'CO' | 'IN' | 'PH' | 'PL';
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

export type OrganizationId = 'global' | 'kenya' | 'colombia' | 'india';
export type ReportingPeriodId = 'term3' | '30d' | 'ay2026';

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

export const ORGANIZATIONS: { id: OrganizationId; label: string; countryFilter: CountryCode | 'all' }[] = [
  { id: 'global', label: 'Global Education Alliance (Demo)', countryFilter: 'all' },
  { id: 'kenya', label: 'Ministry of Education — Kenya', countryFilter: 'KE' },
  { id: 'colombia', label: 'Secretaría de Educación — Colombia', countryFilter: 'CO' },
  { id: 'india', label: 'State Education Grid — India', countryFilter: 'IN' },
];

export const REPORTING_PERIODS: {
  id: ReportingPeriodId;
  label: string;
  attendanceDelta: string;
  riskDelta: string;
  recoveredMultiplier: number;
}[] = [
  { id: 'term3', label: 'Term 3 · 2026', attendanceDelta: '+4.2% vs prior term', riskDelta: '-6.8% vs prior term', recoveredMultiplier: 1 },
  { id: '30d', label: 'Last 30 Days', attendanceDelta: '+1.6% vs prior 30d', riskDelta: '-2.4% vs prior 30d', recoveredMultiplier: 0.28 },
  { id: 'ay2026', label: 'Academic Year 2026', attendanceDelta: '+6.1% YoY', riskDelta: '-11.2% YoY', recoveredMultiplier: 1.42 },
];

export const COUNTRIES: CountryRecord[] = [
  {
    code: 'KE',
    name: 'Kenya',
    lat: 0.02,
    lon: 37.9,
    schoolsCount: 6,
    studentsMonitored: 11420,
    retentionEst: 92.4,
    flaggedCount: 486,
    resourceAvailability: 74,
    activeRequests: 5,
    reusableMaterials: 3420,
    activeInterventions: 4,
    sustainabilityCoverage: 68,
    attendanceRate: 88.2,
    performanceIndex: 76,
    shortagesCount: 3,
    riskScore: 0.72,
  },
  {
    code: 'CO',
    name: 'Colombia',
    lat: 4.57,
    lon: -74.29,
    schoolsCount: 6,
    studentsMonitored: 9640,
    retentionEst: 94.1,
    flaggedCount: 342,
    resourceAvailability: 81,
    activeRequests: 4,
    reusableMaterials: 2890,
    activeInterventions: 3,
    sustainabilityCoverage: 74,
    attendanceRate: 90.5,
    performanceIndex: 81,
    shortagesCount: 2,
    riskScore: 0.54,
  },
  {
    code: 'IN',
    name: 'India',
    lat: 20.59,
    lon: 78.96,
    schoolsCount: 6,
    studentsMonitored: 14280,
    retentionEst: 91.8,
    flaggedCount: 590,
    resourceAvailability: 69,
    activeRequests: 6,
    reusableMaterials: 4180,
    activeInterventions: 4,
    sustainabilityCoverage: 71,
    attendanceRate: 86.9,
    performanceIndex: 78,
    shortagesCount: 4,
    riskScore: 0.78,
  },
  {
    code: 'PH',
    name: 'Philippines',
    lat: 12.87,
    lon: 121.77,
    schoolsCount: 6,
    studentsMonitored: 7940,
    retentionEst: 93.6,
    flaggedCount: 284,
    resourceAvailability: 77,
    activeRequests: 3,
    reusableMaterials: 2310,
    activeInterventions: 3,
    sustainabilityCoverage: 79,
    attendanceRate: 89.4,
    performanceIndex: 80,
    shortagesCount: 2,
    riskScore: 0.49,
  },
  {
    code: 'PL',
    name: 'Poland',
    lat: 51.91,
    lon: 19.14,
    schoolsCount: 6,
    studentsMonitored: 5640,
    retentionEst: 97.2,
    flaggedCount: 140,
    resourceAvailability: 92,
    activeRequests: 2,
    reusableMaterials: 1880,
    activeInterventions: 1,
    sustainabilityCoverage: 86,
    attendanceRate: 95.1,
    performanceIndex: 89,
    shortagesCount: 1,
    riskScore: 0.24,
  },
];

export const SCHOOLS: SchoolRecord[] = [
  // Kenya (6)
  { id: 'SCH-KE-01', name: 'Nakuru Horizon Secondary', country: 'KE', region: 'Rift Valley', lat: -0.30, lon: 36.08, students: 2140, attendance: 84.2, performance: 72, resourceAvailability: 64, sustainabilityCoverage: 65, risk: 'high', materials: 640, shortages: '180 Science Textbooks', interventions: 2 },
  { id: 'SCH-KE-02', name: 'Valley View Primary', country: 'KE', region: 'Rift Valley', lat: -0.51, lon: 35.27, students: 1680, attendance: 86.5, performance: 74, resourceAvailability: 58, sustainabilityCoverage: 61, risk: 'high', materials: 210, shortages: '420 Science Textbooks', interventions: 1 },
  { id: 'SCH-KE-03', name: 'St. Jude Secondary', country: 'KE', region: 'Nairobi Metro', lat: -1.29, lon: 36.82, students: 2450, attendance: 93.1, performance: 85, resourceAvailability: 91, sustainabilityCoverage: 78, risk: 'low', materials: 1120, shortages: 'None reported', interventions: 0 },
  { id: 'SCH-KE-04', name: 'Eldoret STEM Academy', country: 'KE', region: 'Rift Valley', lat: 0.51, lon: 35.26, students: 1890, attendance: 89.4, performance: 79, resourceAvailability: 74, sustainabilityCoverage: 70, risk: 'medium', materials: 510, shortages: '24 Lab Microscopes', interventions: 1 },
  { id: 'SCH-KE-05', name: 'Kisumu Lakeside High', country: 'KE', region: 'Nairobi Metro', lat: -0.09, lon: 34.76, students: 1720, attendance: 87.8, performance: 77, resourceAvailability: 71, sustainabilityCoverage: 64, risk: 'medium', materials: 480, shortages: '30 Tablets', interventions: 0 },
  { id: 'SCH-KE-06', name: 'Thika Ridge Technical', country: 'KE', region: 'Nairobi Metro', lat: -1.03, lon: 37.07, students: 1540, attendance: 90.2, performance: 81, resourceAvailability: 86, sustainabilityCoverage: 72, risk: 'low', materials: 460, shortages: 'None reported', interventions: 0 },

  // Colombia (6)
  { id: 'SCH-CO-01', name: 'Andes Valley School', country: 'CO', region: 'Antioquia', lat: 6.24, lon: -75.58, students: 1820, attendance: 86.1, performance: 74, resourceAvailability: 63, sustainabilityCoverage: 69, risk: 'high', materials: 310, shortages: '120 Math Workbooks', interventions: 1 },
  { id: 'SCH-CO-02', name: 'Bogotá Norte Instituto', country: 'CO', region: 'Cundinamarca', lat: 4.71, lon: -74.07, students: 2190, attendance: 93.8, performance: 86, resourceAvailability: 90, sustainabilityCoverage: 82, risk: 'low', materials: 890, shortages: 'None reported', interventions: 0 },
  { id: 'SCH-CO-03', name: 'Medellín Innovación Colegio', country: 'CO', region: 'Antioquia', lat: 6.17, lon: -75.61, students: 1640, attendance: 91.2, performance: 82, resourceAvailability: 79, sustainabilityCoverage: 76, risk: 'medium', materials: 620, shortages: '15 Projectors', interventions: 1 },
  { id: 'SCH-CO-04', name: 'Soacha Esperanza Primary', country: 'CO', region: 'Cundinamarca', lat: 4.58, lon: -74.21, students: 1490, attendance: 85.4, performance: 73, resourceAvailability: 61, sustainabilityCoverage: 63, risk: 'high', materials: 190, shortages: '260 Exercise Books', interventions: 1 },
  { id: 'SCH-CO-05', name: 'Rionegro Sierra Secondary', country: 'CO', region: 'Antioquia', lat: 6.15, lon: -75.37, students: 1280, attendance: 92.6, performance: 84, resourceAvailability: 88, sustainabilityCoverage: 79, risk: 'low', materials: 490, shortages: 'None reported', interventions: 0 },
  { id: 'SCH-CO-06', name: 'Chía Green Campus', country: 'CO', region: 'Cundinamarca', lat: 4.86, lon: -74.05, students: 1220, attendance: 94.0, performance: 87, resourceAvailability: 92, sustainabilityCoverage: 88, risk: 'low', materials: 390, shortages: 'None reported', interventions: 0 },

  // India (6)
  { id: 'SCH-IN-01', name: 'Jaipur Heritage Vidyalaya', country: 'IN', region: 'Rajasthan', lat: 26.91, lon: 75.78, students: 2840, attendance: 83.7, performance: 72, resourceAvailability: 60, sustainabilityCoverage: 67, risk: 'high', materials: 720, shortages: '40 Desktop PCs', interventions: 2 },
  { id: 'SCH-IN-02', name: 'Pune Civic Secondary', country: 'IN', region: 'Maharashtra', lat: 18.52, lon: 73.85, students: 2610, attendance: 91.5, performance: 83, resourceAvailability: 84, sustainabilityCoverage: 76, risk: 'medium', materials: 1080, shortages: 'None reported', interventions: 1 },
  { id: 'SCH-IN-03', name: 'Udaipur Lakeview School', country: 'IN', region: 'Rajasthan', lat: 24.58, lon: 73.71, students: 2120, attendance: 84.9, performance: 74, resourceAvailability: 59, sustainabilityCoverage: 64, risk: 'high', materials: 340, shortages: '310 Hindi/STEM Kits', interventions: 1 },
  { id: 'SCH-IN-04', name: 'Nashik Progressive High', country: 'IN', region: 'Maharashtra', lat: 19.99, lon: 73.78, students: 2340, attendance: 89.2, performance: 80, resourceAvailability: 74, sustainabilityCoverage: 73, risk: 'medium', materials: 690, shortages: '22 Chemistry Kits', interventions: 0 },
  { id: 'SCH-IN-05', name: 'Jodhpur Desert Academy', country: 'IN', region: 'Rajasthan', lat: 26.23, lon: 73.02, students: 1980, attendance: 82.8, performance: 71, resourceAvailability: 55, sustainabilityCoverage: 62, risk: 'high', materials: 290, shortages: '85 Solar Tablets', interventions: 0 },
  { id: 'SCH-IN-06', name: 'Nagpur Central Model', country: 'IN', region: 'Maharashtra', lat: 21.14, lon: 79.08, students: 2390, attendance: 90.4, performance: 84, resourceAvailability: 85, sustainabilityCoverage: 81, risk: 'low', materials: 1060, shortages: 'None reported', interventions: 0 },

  // Philippines (6)
  { id: 'SCH-PH-01', name: 'Cebu Coastal High School', country: 'PH', region: 'Central Visayas', lat: 10.31, lon: 123.88, students: 1580, attendance: 88.6, performance: 79, resourceAvailability: 78, sustainabilityCoverage: 82, risk: 'medium', materials: 540, shortages: 'None reported', interventions: 1 },
  { id: 'SCH-PH-02', name: 'Manila Bay Science High', country: 'PH', region: 'Metro Manila', lat: 14.59, lon: 120.98, students: 1740, attendance: 93.4, performance: 86, resourceAvailability: 89, sustainabilityCoverage: 85, risk: 'low', materials: 760, shortages: 'None reported', interventions: 0 },
  { id: 'SCH-PH-03', name: 'Bohol Island Integrated', country: 'PH', region: 'Central Visayas', lat: 9.85, lon: 124.14, students: 1120, attendance: 85.1, performance: 74, resourceAvailability: 62, sustainabilityCoverage: 74, risk: 'high', materials: 210, shortages: '150 Reading Modules', interventions: 1 },
  { id: 'SCH-PH-04', name: 'Quezon City Polytechnic', country: 'PH', region: 'Metro Manila', lat: 14.67, lon: 121.04, students: 1490, attendance: 91.0, performance: 83, resourceAvailability: 84, sustainabilityCoverage: 80, risk: 'low', materials: 420, shortages: 'None reported', interventions: 0 },
  { id: 'SCH-PH-05', name: 'Dumaguete Marine School', country: 'PH', region: 'Central Visayas', lat: 9.30, lon: 123.30, students: 980, attendance: 87.9, performance: 77, resourceAvailability: 70, sustainabilityCoverage: 78, risk: 'medium', materials: 190, shortages: '18 Projectors', interventions: 1 },
  { id: 'SCH-PH-06', name: 'Pasig River Academy', country: 'PH', region: 'Metro Manila', lat: 14.57, lon: 121.08, students: 1030, attendance: 90.7, performance: 82, resourceAvailability: 81, sustainabilityCoverage: 76, risk: 'low', materials: 190, shortages: 'None reported', interventions: 0 },

  // Poland (6)
  { id: 'SCH-PL-01', name: 'Warsaw Vistula Lyceum', country: 'PL', region: 'Masovia', lat: 52.22, lon: 21.01, students: 1120, attendance: 96.2, performance: 91, resourceAvailability: 95, sustainabilityCoverage: 89, risk: 'low', materials: 480, shortages: 'None reported', interventions: 0 },
  { id: 'SCH-PL-02', name: 'Kraków Jagiellon Tech', country: 'PL', region: 'Lesser Poland', lat: 50.06, lon: 19.94, students: 980, attendance: 95.4, performance: 90, resourceAvailability: 94, sustainabilityCoverage: 87, risk: 'low', materials: 410, shortages: 'None reported', interventions: 0 },
  { id: 'SCH-PL-03', name: 'Radom Regional School', country: 'PL', region: 'Masovia', lat: 51.40, lon: 21.14, students: 890, attendance: 93.1, performance: 84, resourceAvailability: 82, sustainabilityCoverage: 81, risk: 'medium', materials: 290, shortages: '12 Laptops', interventions: 1 },
  { id: 'SCH-PL-04', name: 'Tarnów Civic Gymnasium', country: 'PL', region: 'Lesser Poland', lat: 50.01, lon: 20.98, students: 840, attendance: 94.8, performance: 88, resourceAvailability: 91, sustainabilityCoverage: 85, risk: 'low', materials: 260, shortages: 'None reported', interventions: 0 },
  { id: 'SCH-PL-05', name: 'Płock Eco-Secondary', country: 'PL', region: 'Masovia', lat: 52.54, lon: 19.70, students: 920, attendance: 95.8, performance: 89, resourceAvailability: 93, sustainabilityCoverage: 91, risk: 'low', materials: 240, shortages: 'None reported', interventions: 0 },
  { id: 'SCH-PL-06', name: 'Nowy Sącz Mountain High', country: 'PL', region: 'Lesser Poland', lat: 49.62, lon: 20.69, students: 890, attendance: 95.3, performance: 88, resourceAvailability: 92, sustainabilityCoverage: 84, risk: 'low', materials: 200, shortages: 'None reported', interventions: 0 },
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

export const INITIAL_NOTIFICATIONS: NotificationAlert[] = [
  {
    id: 'ALT-01',
    title: 'High-risk attendance drop flagged',
    detail: 'Nakuru Horizon Secondary · 14 synthetic records flagged for counselor review.',
    tone: 'error',
    targetView: 'early-warning',
    targetSchoolId: 'SCH-KE-01',
    read: false,
    timestamp: '14m ago',
  },
  {
    id: 'ALT-02',
    title: 'New redistribution match (94% fit)',
    detail: '420 Science Textbooks matched from St. Jude Secondary to Valley View Primary.',
    tone: 'secondary',
    targetView: 'resource-redistribution',
    targetSchoolId: 'SCH-KE-02',
    read: false,
    timestamp: '42m ago',
  },
  {
    id: 'ALT-03',
    title: 'Transfer #TR-09 receipt confirmed',
    detail: '35 refurbished tablets verified at Cebu Coastal High School.',
    tone: 'tertiary',
    targetView: 'resource-redistribution',
    targetSchoolId: 'SCH-PH-01',
    read: false,
    timestamp: '2h ago',
  },
  {
    id: 'ALT-04',
    title: 'Resource shortage alert',
    detail: 'Andes Valley School requested 120 mathematics workbooks.',
    tone: 'warning',
    targetView: 'resource-requests',
    targetSchoolId: 'SCH-CO-01',
    read: false,
    timestamp: '4h ago',
  },
];

export const STUDENT_COHORTS: StudentCohortRecord[] = [
  { id: 'STU-9014', anonymizedCode: 'KE-RV-1042', schoolId: 'SCH-KE-01', schoolName: 'Nakuru Horizon Secondary', country: 'KE', grade: 'Grade 10', attendance: 71.4, academicTrend: '-9.2%', risk: 'high', primaryFactor: 'Consecutive absences (11 days)', counselor: 'A. Kamau', caseId: 'CASE-01' },
  { id: 'STU-9015', anonymizedCode: 'KE-RV-1188', schoolId: 'SCH-KE-02', schoolName: 'Valley View Primary', country: 'KE', grade: 'Grade 7', attendance: 74.8, academicTrend: '-6.5%', risk: 'high', primaryFactor: 'Textbook shortage & transport', counselor: 'M. Ochieng', caseId: 'CASE-02' },
  { id: 'STU-9016', anonymizedCode: 'IN-RJ-2031', schoolId: 'SCH-IN-01', schoolName: 'Jaipur Heritage Vidyalaya', country: 'IN', grade: 'Grade 11', attendance: 73.2, academicTrend: '-8.1%', risk: 'high', primaryFactor: 'Seasonal migration risk', counselor: 'R. Sharma', caseId: 'CASE-03' },
  { id: 'STU-9017', anonymizedCode: 'IN-RJ-2240', schoolId: 'SCH-IN-05', schoolName: 'Jodhpur Desert Academy', country: 'IN', grade: 'Grade 9', attendance: 76.0, academicTrend: '-7.4%', risk: 'high', primaryFactor: 'Digital device access gap', counselor: 'P. Rathore', caseId: null },
  { id: 'STU-9018', anonymizedCode: 'CO-AN-3089', schoolId: 'SCH-CO-01', schoolName: 'Andes Valley School', country: 'CO', grade: 'Grade 8', attendance: 78.5, academicTrend: '-5.8%', risk: 'high', primaryFactor: 'Math assessment regression', counselor: 'L. Mendoza', caseId: 'CASE-04' },
  { id: 'STU-9019', anonymizedCode: 'CO-CU-3312', schoolId: 'SCH-CO-04', schoolName: 'Soacha Esperanza Primary', country: 'CO', grade: 'Grade 6', attendance: 79.1, academicTrend: '-6.0%', risk: 'high', primaryFactor: 'Household nutrition & attendance', counselor: 'C. Vargas', caseId: 'CASE-05' },
  { id: 'STU-9020', anonymizedCode: 'PH-CV-4012', schoolId: 'SCH-PH-03', schoolName: 'Bohol Island Integrated', country: 'PH', grade: 'Grade 9', attendance: 77.6, academicTrend: '-5.2%', risk: 'high', primaryFactor: 'Typhoon ferry disruption', counselor: 'J. Santos', caseId: 'CASE-06' },
  { id: 'STU-9021', anonymizedCode: 'KE-RV-1402', schoolId: 'SCH-KE-04', schoolName: 'Eldoret STEM Academy', country: 'KE', grade: 'Grade 11', attendance: 85.4, academicTrend: '-2.1%', risk: 'medium', primaryFactor: 'Lab equipment wait time', counselor: 'A. Kamau', caseId: 'CASE-07' },
  { id: 'STU-9022', anonymizedCode: 'IN-MH-2491', schoolId: 'SCH-IN-04', schoolName: 'Nashik Progressive High', country: 'IN', grade: 'Grade 10', attendance: 86.2, academicTrend: '-1.8%', risk: 'medium', primaryFactor: 'STEM homework completion dip', counselor: 'S. Kulkarni', caseId: null },
  { id: 'STU-9023', anonymizedCode: 'PL-MA-5018', schoolId: 'SCH-PL-03', schoolName: 'Radom Regional School', country: 'PL', grade: 'Grade 10', attendance: 88.4, academicTrend: '-2.9%', risk: 'medium', primaryFactor: 'Shared laptop bottleneck', counselor: 'M. Kowalska', caseId: 'CASE-08' },
  { id: 'STU-9024', anonymizedCode: 'PH-CV-4190', schoolId: 'SCH-PH-05', schoolName: 'Dumaguete Marine School', country: 'PH', grade: 'Grade 8', attendance: 86.9, academicTrend: '-1.5%', risk: 'medium', primaryFactor: 'Late morning arrivals', counselor: 'E. Reyes', caseId: 'CASE-09' },
  { id: 'STU-9025', anonymizedCode: 'KE-NB-1620', schoolId: 'SCH-KE-03', schoolName: 'St. Jude Secondary', country: 'KE', grade: 'Grade 12', attendance: 95.8, academicTrend: '+3.4%', risk: 'low', primaryFactor: 'Nominal progression', counselor: 'D. Mwangi', caseId: null },
  { id: 'STU-9026', anonymizedCode: 'CO-CU-3580', schoolId: 'SCH-CO-02', schoolName: 'Bogotá Norte Instituto', country: 'CO', grade: 'Grade 11', attendance: 96.2, academicTrend: '+2.8%', risk: 'low', primaryFactor: 'Nominal progression', counselor: 'S. Rojas', caseId: null },
  { id: 'STU-9027', anonymizedCode: 'PL-MA-5190', schoolId: 'SCH-PL-01', schoolName: 'Warsaw Vistula Lyceum', country: 'PL', grade: 'Grade 12', attendance: 97.4, academicTrend: '+4.1%', risk: 'low', primaryFactor: 'Nominal progression', counselor: 'P. Nowak', caseId: null },
];

export const INITIAL_CASES: InterventionCaseRecord[] = [
  { id: 'CASE-01', title: 'Rift Valley Attendance Recovery Cohort', schoolId: 'SCH-KE-01', schoolName: 'Nakuru Horizon Secondary', country: 'KE', studentsAffected: 14, priority: 'high', status: 'In Progress', lead: 'A. Kamau', updatedAt: 'Today, 09:40', summary: 'Home outreach and midday meal subsidy activated for 14 flagged Grade 10 learners.' },
  { id: 'CASE-02', title: 'Primary Science Textbook Pairing', schoolId: 'SCH-KE-02', schoolName: 'Valley View Primary', country: 'KE', studentsAffected: 185, priority: 'high', status: 'Under Review', lead: 'M. Ochieng', updatedAt: 'Today, 08:15', summary: 'Awaiting regional sign-off on 420-unit surplus transfer from St. Jude Secondary.' },
  { id: 'CASE-03', title: 'Rajasthan Seasonal Attendance Bridge', schoolId: 'SCH-IN-01', schoolName: 'Jaipur Heritage Vidyalaya', country: 'IN', studentsAffected: 26, priority: 'high', status: 'In Progress', lead: 'R. Sharma', updatedAt: 'Yesterday', summary: 'Flexible modular catch-up packets and guardian check-ins deployed.' },
  { id: 'CASE-04', title: 'Antioquia Numeracy Mentoring Pod', schoolId: 'SCH-CO-01', schoolName: 'Andes Valley School', country: 'CO', studentsAffected: 19, priority: 'high', status: 'In Progress', lead: 'L. Mendoza', updatedAt: 'Yesterday', summary: 'Peer tutoring paired with pending 120 math workbook shipment.' },
  { id: 'CASE-05', title: 'Soacha Early Primary Retention Plan', schoolId: 'SCH-CO-04', schoolName: 'Soacha Esperanza Primary', country: 'CO', studentsAffected: 22, priority: 'high', status: 'Under Review', lead: 'C. Vargas', updatedAt: '2d ago', summary: 'Social worker visit schedule pending supervisor allocation.' },
  { id: 'CASE-06', title: 'Central Visayas Coastal Transit Support', schoolId: 'SCH-PH-03', schoolName: 'Bohol Island Integrated', country: 'PH', studentsAffected: 16, priority: 'high', status: 'In Progress', lead: 'J. Santos', updatedAt: '2d ago', summary: 'Offline reading modules distributed for weather-affected ferry routes.' },
  { id: 'CASE-07', title: 'Eldoret Lab Rotation Schedule', schoolId: 'SCH-KE-04', schoolName: 'Eldoret STEM Academy', country: 'KE', studentsAffected: 42, priority: 'medium', status: 'In Progress', lead: 'A. Kamau', updatedAt: '3d ago', summary: 'Temporary shared microscopy shifts pending 24 microscope transfer.' },
  { id: 'CASE-08', title: 'Masovia Device Loaner Expansion', schoolId: 'SCH-PL-03', schoolName: 'Radom Regional School', country: 'PL', studentsAffected: 12, priority: 'medium', status: 'Under Review', lead: 'M. Kowalska', updatedAt: '3d ago', summary: 'Requesting 12 refurbished laptops from Warsaw Vistula surplus.' },
  { id: 'CASE-09', title: 'Dumaguete Morning Check-in Pilot', schoolId: 'SCH-PH-05', schoolName: 'Dumaguete Marine School', country: 'PH', studentsAffected: 11, priority: 'medium', status: 'In Progress', lead: 'E. Reyes', updatedAt: '4d ago', summary: 'Advisory homeroom SMS alerts showing +3.2% punctuality improvement.' },
  { id: 'CASE-10', title: 'Udaipur Bilingual STEM Packet Rollout', schoolId: 'SCH-IN-03', schoolName: 'Udaipur Lakeview School', country: 'IN', studentsAffected: 48, priority: 'high', status: 'In Progress', lead: 'N. Joshi', updatedAt: '4d ago', summary: '310 bilingual STEM kits queued for regional courier.' },
  { id: 'CASE-11', title: 'Nakuru Grade 11 Exam Readiness', schoolId: 'SCH-KE-01', schoolName: 'Nakuru Horizon Secondary', country: 'KE', studentsAffected: 18, priority: 'medium', status: 'In Progress', lead: 'A. Kamau', updatedAt: '5d ago', summary: 'After-school revision labs running 3 days/week.' },
  { id: 'CASE-12', title: 'Jaipur Workstation Refurbishment', schoolId: 'SCH-IN-01', schoolName: 'Jaipur Heritage Vidyalaya', country: 'IN', studentsAffected: 64, priority: 'high', status: 'Under Review', lead: 'R. Sharma', updatedAt: '5d ago', summary: '40 desktop PCs allocated from Pune Civic Secondary reserve.' },
  { id: 'CASE-13', title: 'Pune Digital Literacy Remediation', schoolId: 'SCH-IN-02', schoolName: 'Pune Civic Secondary', country: 'IN', studentsAffected: 15, priority: 'medium', status: 'In Progress', lead: 'V. Deshmukh', updatedAt: '6d ago', summary: 'Weekend foundational coding clinic for incoming transfer students.' },
  { id: 'CASE-14', title: 'Medellín Visual Learning Lab', schoolId: 'SCH-CO-03', schoolName: 'Medellín Innovación Colegio', country: 'CO', studentsAffected: 28, priority: 'medium', status: 'In Progress', lead: 'G. Salazar', updatedAt: '1w ago', summary: 'Shared classroom projector rotation active across 4 rooms.' },
  { id: 'CASE-15', title: 'Cebu Tablet Onboarding Cohort', schoolId: 'SCH-PH-01', schoolName: 'Cebu Coastal High School', country: 'PH', studentsAffected: 35, priority: 'medium', status: 'In Progress', lead: 'D. Cruz', updatedAt: '1w ago', summary: '35 refurbished tablets from Warsaw confirmed and issued to Grade 9.' },
];

export const INITIAL_INVENTORY: MaterialInventoryItem[] = [
  { id: 'INV-101', item: 'Secondary Science Textbooks (Ed. 2025)', category: 'Textbooks', schoolId: 'SCH-KE-03', schoolName: 'St. Jude Secondary', country: 'KE', quantity: 420, condition: 'Grade A', status: 'Reserved' },
  { id: 'INV-102', item: 'Refurbished Classroom Tablets (10")', category: 'Devices', schoolId: 'SCH-PL-01', schoolName: 'Warsaw Vistula Lyceum', country: 'PL', quantity: 35, condition: 'Refurbished', status: 'Dispatched' },
  { id: 'INV-103', item: 'Desktop Workstations (Core i5)', category: 'Devices', schoolId: 'SCH-IN-02', schoolName: 'Pune Civic Secondary', country: 'IN', quantity: 45, condition: 'Refurbished', status: 'Ready for Match' },
  { id: 'INV-104', item: 'Bilingual STEM Activity Kits', category: 'Lab Kits', schoolId: 'SCH-IN-06', schoolName: 'Nagpur Central Model', country: 'IN', quantity: 320, condition: 'Grade A', status: 'Ready for Match' },
  { id: 'INV-105', item: 'Mathematics Workbooks (Grade 7–9)', category: 'Workbooks', schoolId: 'SCH-CO-02', schoolName: 'Bogotá Norte Instituto', country: 'CO', quantity: 180, condition: 'Grade A', status: 'Ready for Match' },
  { id: 'INV-106', item: 'LED Classroom Projectors', category: 'Projectors', schoolId: 'SCH-PH-02', schoolName: 'Manila Bay Science High', country: 'PH', quantity: 22, condition: 'Grade B', status: 'Ready for Match' },
  { id: 'INV-107', item: 'Optical Lab Microscopes', category: 'Lab Kits', schoolId: 'SCH-KE-06', schoolName: 'Thika Ridge Technical', country: 'KE', quantity: 28, condition: 'Grade A', status: 'Ready for Match' },
  { id: 'INV-108', item: 'Refurbished Student Laptops', category: 'Devices', schoolId: 'SCH-PL-02', schoolName: 'Kraków Jagiellon Tech', country: 'PL', quantity: 18, condition: 'Refurbished', status: 'Ready for Match' },
];

export const INITIAL_MATCHES: RedistributionMatch[] = [
  { id: 'RM-12', material: '420 Science Textbooks', quantity: 420, fromSchool: 'St. Jude Secondary', fromCountry: 'KE', toSchool: 'Valley View Primary', toCountry: 'KE', fitScore: 94, estimatedSavingsUsd: 10920, co2AvoidedKg: 540, status: 'Proposed' },
  { id: 'RM-14', material: '40 Desktop PCs', quantity: 40, fromSchool: 'Pune Civic Secondary', fromCountry: 'IN', toSchool: 'Jaipur Heritage Vidyalaya', toCountry: 'IN', fitScore: 91, estimatedSavingsUsd: 18400, co2AvoidedKg: 1420, status: 'Proposed' },
  { id: 'RM-15', material: '120 Math Workbooks', quantity: 120, fromSchool: 'Bogotá Norte Instituto', fromCountry: 'CO', toSchool: 'Andes Valley School', toCountry: 'CO', fitScore: 96, estimatedSavingsUsd: 2160, co2AvoidedKg: 145, status: 'In Transit' },
  { id: 'TR-09', material: '35 Refurbished Tablets', quantity: 35, fromSchool: 'Warsaw Vistula Lyceum', fromCountry: 'PL', toSchool: 'Cebu Coastal High School', toCountry: 'PH', fitScore: 98, estimatedSavingsUsd: 8750, co2AvoidedKg: 610, status: 'Confirmed' },
  { id: 'RM-16', material: '24 Lab Microscopes', quantity: 24, fromSchool: 'Thika Ridge Technical', fromCountry: 'KE', toSchool: 'Eldoret STEM Academy', toCountry: 'KE', fitScore: 89, estimatedSavingsUsd: 5280, co2AvoidedKg: 210, status: 'Proposed' },
];

export const INITIAL_REQUESTS: ResourceRequestRecord[] = [
  { id: 'REQ-401', schoolId: 'SCH-KE-02', schoolName: 'Valley View Primary', country: 'KE', itemNeeded: 'Science Textbooks', quantity: 420, urgency: 'high', requestedOn: '2026-11-24', matchedStatus: 'Match Found' },
  { id: 'REQ-402', schoolId: 'SCH-CO-01', schoolName: 'Andes Valley School', country: 'CO', itemNeeded: 'Math Workbooks', quantity: 120, urgency: 'high', requestedOn: '2026-11-25', matchedStatus: 'Match Found' },
  { id: 'REQ-403', schoolId: 'SCH-IN-01', schoolName: 'Jaipur Heritage Vidyalaya', country: 'IN', itemNeeded: 'Desktop PCs', quantity: 40, urgency: 'high', requestedOn: '2026-11-23', matchedStatus: 'Match Found' },
  { id: 'REQ-404', schoolId: 'SCH-IN-05', schoolName: 'Jodhpur Desert Academy', country: 'IN', itemNeeded: 'Solar Tablets', quantity: 85, urgency: 'high', requestedOn: '2026-11-26', matchedStatus: 'Unmatched' },
  { id: 'REQ-405', schoolId: 'SCH-PH-03', schoolName: 'Bohol Island Integrated', country: 'PH', itemNeeded: 'Reading Modules', quantity: 150, urgency: 'high', requestedOn: '2026-11-27', matchedStatus: 'Unmatched' },
  { id: 'REQ-406', schoolId: 'SCH-PL-03', schoolName: 'Radom Regional School', country: 'PL', itemNeeded: 'Student Laptops', quantity: 12, urgency: 'medium', requestedOn: '2026-11-22', matchedStatus: 'Match Found' },
];

export const INITIAL_PLANNER_MILESTONES: PlannerMilestone[] = [
  { id: 'PLN-01', title: 'Rift Valley counselor attendance review', country: 'KE', dueDate: '2026-12-02', owner: 'A. Kamau', category: 'Counseling', completed: false },
  { id: 'PLN-02', title: 'Dispatch 420 science textbooks (#RM-12)', country: 'KE', dueDate: '2026-12-04', owner: 'Regional Logistics Hub', category: 'Logistics', completed: false },
  { id: 'PLN-03', title: 'Verify Jaipur PC lab electrical readiness', country: 'IN', dueDate: '2026-12-05', owner: 'R. Sharma', category: 'Audit', completed: true },
  { id: 'PLN-04', title: 'Antioquia numeracy mid-term checkpoint', country: 'CO', dueDate: '2026-12-08', owner: 'L. Mendoza', category: 'Counseling', completed: false },
  { id: 'PLN-05', title: 'Central Visayas reading kit receipt audit', country: 'PH', dueDate: '2026-12-10', owner: 'J. Santos', category: 'Logistics', completed: false },
];

export const DATA_SOURCE_PIPELINES = [
  { id: 'SRC-01', name: 'Kenya NEMIS Regional Sync', region: 'East Africa (6 Schools)', records: '11,420 students', cadence: 'Every 6 hours', lastSync: '18 mins ago', status: 'Healthy' },
  { id: 'SRC-02', name: 'Colombia SIMAT Connector', region: 'Andean Grid (6 Schools)', records: '9,640 students', cadence: 'Daily 02:00 UTC', lastSync: '3 hours ago', status: 'Healthy' },
  { id: 'SRC-03', name: 'India State UDISE+ Feed', region: 'Rajasthan & Maharashtra', records: '14,280 students', cadence: 'Every 12 hours', lastSync: '46 mins ago', status: 'Healthy' },
  { id: 'SRC-04', name: 'Philippines LIS Gateway', region: 'Visayas & Metro Manila', records: '7,940 students', cadence: 'Every 6 hours', lastSync: '1 hour ago', status: 'Healthy' },
  { id: 'SRC-05', name: 'Poland SIO Telemetry Bridge', region: 'Masovia & Lesser Poland', records: '5,640 students', cadence: 'Hourly', lastSync: '11 mins ago', status: 'Healthy' },
];

export const INITIAL_TEAM_MEMBERS = [
  { id: 'USR-01', name: 'Dr. Elena Rostova', email: 'e.rostova@learnflow.org', role: 'Global Administrator', region: 'Global Network', active: true },
  { id: 'USR-02', name: 'Amara Kamau', email: 'a.kamau@education.go.ke', role: 'Regional Coordinator', region: 'Kenya (Rift Valley)', active: true },
  { id: 'USR-03', name: 'Lucía Mendoza', email: 'l.mendoza@educacion.gov.co', role: 'Intervention Lead', region: 'Colombia (Antioquia)', active: true },
  { id: 'USR-04', name: 'Rohan Sharma', email: 'r.sharma@rajedu.in', role: 'Resource Planner', region: 'India (Rajasthan)', active: true },
  { id: 'USR-05', name: 'Magdalena Kowalska', email: 'm.kowalska@edu.pl', role: 'Sustainability Auditor', region: 'Poland (Masovia)', active: true },
];
