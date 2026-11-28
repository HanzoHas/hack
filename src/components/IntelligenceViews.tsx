import React, { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  RefreshCw,
  ArrowRight,
  Leaf,
  PackageCheck,
} from 'lucide-react';
import {
  COUNTRIES,
  CountryCode,
  CountryRecord,
  DATA_SOURCE_PIPELINES,
  INITIAL_TEAM_MEMBERS,
  InterventionCaseRecord,
  LayerKey,
  MaterialInventoryItem,
  NavSectionId,
  PlannerMilestone,
  RedistributionMatch,
  ResourceRequestRecord,
  RiskLevel,
  SCHOOLS,
  SchoolRecord,
  STUDENT_COHORTS,
} from '../data/networkData';
import { GlobeViewport } from './GlobeViewport';

interface IntelligenceViewsProps {
  activeNav: NavSectionId;
  searchQuery: string;
  countryFilter: CountryCode | 'all';
  onChangeCountryFilter: (c: CountryCode | 'all') => void;
  selectedCountry: CountryRecord;
  selectedSchool: SchoolRecord | null;
  onSelectCountry: (c: CountryRecord) => void;
  onSelectSchool: (s: SchoolRecord) => void;
  onNavigate: (nav: NavSectionId) => void;
  cases: InterventionCaseRecord[];
  onUpdateCaseStatus: (id: string, status: InterventionCaseRecord['status']) => void;
  onCreateCase: (schoolId: string, title: string, summary: string) => void;
  inventory: MaterialInventoryItem[];
  matches: RedistributionMatch[];
  onAdvanceMatch: (id: string) => void;
  requests: ResourceRequestRecord[];
  onFulfillRequest: (id: string) => void;
  milestones: PlannerMilestone[];
  onToggleMilestone: (id: string) => void;
  onAddMilestone: (title: string, country: CountryCode, dueDate: string) => void;
}

const riskBadgeStyle = (risk: RiskLevel) =>
  risk === 'high'
    ? 'bg-light-error-container text-light-on-error-container'
    : risk === 'medium'
    ? 'bg-light-warning-container text-light-on-warning-container'
    : 'bg-light-tertiary-container text-light-on-tertiary-container';

export const IntelligenceViews: React.FC<IntelligenceViewsProps> = ({
  activeNav,
  searchQuery,
  countryFilter,
  onChangeCountryFilter,
  selectedCountry,
  selectedSchool,
  onSelectCountry,
  onSelectSchool,
  onNavigate,
  cases,
  onUpdateCaseStatus,
  onCreateCase,
  inventory,
  matches,
  onAdvanceMatch,
  requests,
  onFulfillRequest,
  milestones,
  onToggleMilestone,
  onAddMilestone,
}) => {
  const [riskTab, setRiskTab] = useState<'all' | RiskLevel>('all');
  const [caseTab, setCaseTab] = useState<'all' | InterventionCaseRecord['status']>('all');
  const [newCaseSchoolId, setNewCaseSchoolId] = useState<string>(SCHOOLS[0].id);
  const [newCaseTitle, setNewCaseTitle] = useState('');
  const [newCaseSummary, setNewCaseSummary] = useState('');
  const [showNewCaseForm, setShowNewCaseForm] = useState(false);

  const [resourceLayer, setResourceLayer] = useState<LayerKey>('reusable_materials');
  const [resourceRiskFilter, setResourceRiskFilter] = useState<'all' | 'high' | 'medium'>('all');

  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneCountry, setNewMilestoneCountry] = useState<CountryCode>('KE');
  const [newMilestoneDate, setNewMilestoneDate] = useState('2026-12-14');

  const [syncingSourceId, setSyncingSourceId] = useState<string | null>(null);
  const [lastSyncedMap, setLastSyncedMap] = useState<Record<string, string>>({});

  const [teamMembers, setTeamMembers] = useState(INITIAL_TEAM_MEMBERS);

  const q = searchQuery.trim().toLowerCase();

  const scopedCountries = COUNTRIES.filter(
    (c) => countryFilter === 'all' || c.code === countryFilter
  );
  const scopedSchools = SCHOOLS.filter(
    (s) => countryFilter === 'all' || s.country === countryFilter
  );

  // 1. Education Insights
  if (activeNav === 'education-insights') {
    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-light-secondary">OVERVIEW · REGIONAL BENCHMARKS</p>
            <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
              Education Insights
            </h1>
            <p className="text-sm text-light-on-surface-variant mt-1">
              Cross-country comparison of attendance, academic performance, retention, and resource availability.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('global-intelligence')}
            className="px-3.5 py-2 rounded-sm bg-light-primary text-light-on-primary text-xs font-medium whitespace-nowrap shrink-0"
          >
            Back to 3D Globe
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-light-surface border border-light-outline-variant rounded p-5 flex flex-col gap-4">
            <h2 className="text-base font-semibold text-light-on-surface">
              Attendance &amp; Retention by Country
            </h2>
            <div className="flex flex-col gap-3.5">
              {scopedCountries.map((c) => (
                <div key={c.code} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-light-on-surface">{c.name}</span>
                    <span className="font-mono text-light-on-surface-variant tabular-nums">
                      {c.attendanceRate}% attendance · {c.retentionEst}% retention
                    </span>
                  </div>
                  <div className="h-2.5 bg-light-surface-low rounded-xs overflow-hidden flex">
                    <div
                      className="bg-light-secondary h-full"
                      style={{ width: `${c.attendanceRate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-light-surface border border-light-outline-variant rounded p-5 flex flex-col gap-4">
            <h2 className="text-base font-semibold text-light-on-surface">
              Performance Index &amp; Resource Readiness
            </h2>
            <div className="flex flex-col gap-3.5">
              {scopedCountries.map((c) => (
                <div key={c.code} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-light-on-surface">{c.name}</span>
                    <span className="font-mono text-light-on-surface-variant tabular-nums">
                      Index {c.performanceIndex}/100 · {c.resourceAvailability}% stocked
                    </span>
                  </div>
                  <div className="h-2.5 bg-light-surface-low rounded-xs overflow-hidden flex">
                    <div
                      className="bg-light-tertiary h-full"
                      style={{ width: `${c.performanceIndex}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="bg-light-surface border border-light-outline-variant rounded overflow-hidden">
          <div className="px-4 py-3 border-b border-light-outline-variant">
            <h2 className="text-base font-semibold text-light-on-surface">
              Priority Regional Insights
            </h2>
          </div>
          <div className="divide-y divide-light-outline-variant">
            {scopedSchools
              .filter((s) => s.risk === 'high')
              .map((s) => (
                <div
                  key={s.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-light-on-surface">{s.name}</p>
                    <p className="text-xs text-light-on-surface-variant">
                      {s.region}, {s.country} · Attendance {s.attendance}% · Shortage: {s.shortages}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSchool(s);
                      onNavigate('early-warning');
                    }}
                    className="px-3 py-1.5 rounded-sm border border-light-outline-variant text-xs font-medium text-light-on-surface hover:bg-light-surface-low whitespace-nowrap self-start sm:self-auto"
                  >
                    Review Cohort
                  </button>
                </div>
              ))}
          </div>
        </section>
      </div>
    );
  }

  // 2. Early Warning System & Student Directory
  if (activeNav === 'early-warning' || activeNav === 'student-directory') {
    const isWarningView = activeNav === 'early-warning';
    const filteredStudents = STUDENT_COHORTS.filter((stu) => {
      if (countryFilter !== 'all' && stu.country !== countryFilter) return false;
      if (isWarningView && riskTab === 'all' && stu.risk === 'low') return false;
      if (riskTab !== 'all' && stu.risk !== riskTab) return false;
      if (
        q &&
        !stu.anonymizedCode.toLowerCase().includes(q) &&
        !stu.schoolName.toLowerCase().includes(q) &&
        !stu.primaryFactor.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-light-secondary">
              STUDENT INTELLIGENCE · ANONYMIZED SYNTHETIC COHORT
            </p>
            <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
              {isWarningView ? 'Early Warning System' : 'Student Directory'}
            </h1>
            <p className="text-sm text-light-on-surface-variant mt-1">
              {isWarningView
                ? 'Students flagged by multi-factor attendance and academic regression thresholds for human counselor review.'
                : 'Anonymized learner cohort records across all 5 countries and 30 partner schools.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {(['all', 'high', 'medium', 'low'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setRiskTab(tier)}
                className={`px-3 py-1.5 rounded-sm text-xs font-medium capitalize whitespace-nowrap ${
                  riskTab === tier
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-low'
                }`}
              >
                {tier === 'all' ? (isWarningView ? 'All Flagged' : 'All Tiers') : tier}
              </button>
            ))}
          </div>
        </header>

        <section className="bg-light-surface border border-light-outline-variant rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Learner ID
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    School &amp; Grade
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Attendance
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Academic Trend
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Primary Signal
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Risk
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredStudents.map((stu) => (
                  <tr key={stu.id} className="hover:bg-light-surface-low">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-light-on-surface">
                      {stu.anonymizedCode}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-light-on-surface">{stu.schoolName}</p>
                      <p className="text-[11px] text-light-on-surface-variant">
                        {stu.grade} · Counselor: {stu.counselor}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-light-on-surface">
                      {stu.attendance}%
                    </td>
                    <td
                      className={`px-4 py-3 text-sm font-mono tabular-nums ${
                        stu.academicTrend.startsWith('-')
                          ? 'text-light-error'
                          : 'text-light-tertiary'
                      }`}
                    >
                      {stu.academicTrend}
                    </td>
                    <td className="px-4 py-3 text-xs text-light-on-surface-variant">
                      {stu.primaryFactor}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-xs text-[11px] font-semibold uppercase ${riskBadgeStyle(
                          stu.risk
                        )}`}
                      >
                        {stu.risk}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (!stu.caseId) {
                            onCreateCase(
                              stu.schoolId,
                              `Support Plan · ${stu.anonymizedCode}`,
                              `Initiated from Early Warning signal: ${stu.primaryFactor}.`
                            );
                          }
                          onNavigate('intervention-cases');
                        }}
                        className="px-2.5 py-1 rounded-sm border border-light-outline-variant text-[11px] font-medium text-light-on-surface hover:bg-light-surface-container whitespace-nowrap"
                      >
                        {stu.caseId ? `View ${stu.caseId}` : 'Open Case'}
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-xs text-light-on-surface-variant">
                      No anonymized student records match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // 3. Risk Analysis
  if (activeNav === 'risk-analysis') {
    const highRiskSchools = scopedSchools.filter((s) => s.risk === 'high');
    const medRiskSchools = scopedSchools.filter((s) => s.risk === 'medium');
    return (
      <div className="flex flex-col gap-6">
        <header>
          <p className="font-mono text-xs text-light-secondary">
            STUDENT INTELLIGENCE · VULNERABILITY DRIVERS
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
            Risk Analysis
          </h1>
          <p className="text-sm text-light-on-surface-variant mt-1">
            Breakdown of compound dropout drivers across countries, regions, and school sites.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <article className="bg-light-surface border border-light-outline-variant rounded p-4">
            <p className="text-xs font-medium text-light-on-surface-variant">High-Risk Schools</p>
            <p className="text-2xl font-semibold text-light-error tabular-nums mt-1">
              {highRiskSchools.length}
            </p>
            <p className="text-xs text-light-on-surface-variant mt-1">
              Attendance &lt;87% or urgent resource gaps
            </p>
          </article>
          <article className="bg-light-surface border border-light-outline-variant rounded p-4">
            <p className="text-xs font-medium text-light-on-surface-variant">Medium-Risk Schools</p>
            <p className="text-2xl font-semibold text-light-warning tabular-nums mt-1">
              {medRiskSchools.length}
            </p>
            <p className="text-xs text-light-on-surface-variant mt-1">
              Localized equipment or punctuality drift
            </p>
          </article>
          <article className="bg-light-surface border border-light-outline-variant rounded p-4">
            <p className="text-xs font-medium text-light-on-surface-variant">Primary Compound Driver</p>
            <p className="text-lg font-semibold text-light-on-surface mt-1">
              Textbook &amp; Transit Access
            </p>
            <p className="text-xs text-light-on-surface-variant mt-1">
              Accounts for 61% of flagged high-risk cohorts
            </p>
          </article>
        </div>

        <section className="bg-light-surface border border-light-outline-variant rounded p-5 flex flex-col gap-4">
          <h2 className="text-base font-semibold text-light-on-surface">
            Composite Country Vulnerability Index
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {scopedCountries.map((c) => (
              <div
                key={c.code}
                className="p-4 rounded-sm bg-light-surface-low border border-light-outline-variant flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-light-on-surface">{c.name}</span>
                  <span className="font-mono text-xs font-semibold text-light-on-surface tabular-nums">
                    {(c.riskScore * 100).toFixed(0)}/100
                  </span>
                </div>
                <div className="h-2 bg-light-surface-container rounded-xs overflow-hidden">
                  <div
                    className={`h-full ${
                      c.riskScore > 0.65
                        ? 'bg-crimson-signal'
                        : c.riskScore > 0.45
                        ? 'bg-amber-signal'
                        : 'bg-emerald-signal'
                    }`}
                    style={{ width: `${c.riskScore * 100}%` }}
                  />
                </div>
                <p className="text-xs text-light-on-surface-variant tabular-nums">
                  {c.flaggedCount} flagged students · {c.shortagesCount} schools with shortages
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // 4. Intervention Cases
  if (activeNav === 'intervention-cases') {
    const filteredCases = cases.filter((c) => {
      if (countryFilter !== 'all' && c.country !== countryFilter) return false;
      if (caseTab !== 'all' && c.status !== caseTab) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.schoolName.toLowerCase().includes(q) &&
        !c.id.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const handleSubmitCase = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newCaseTitle.trim()) return;
      onCreateCase(
        newCaseSchoolId,
        newCaseTitle.trim(),
        newCaseSummary.trim() || 'Counselor review and resource pairing initiated.'
      );
      setNewCaseTitle('');
      setNewCaseSummary('');
      setShowNewCaseForm(false);
    };

    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-light-secondary">
              STUDENT INTELLIGENCE · CASE COORDINATION
            </p>
            <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
              Intervention Cases
            </h1>
            <p className="text-sm text-light-on-surface-variant mt-1">
              Track active school-level intervention cohorts, counselor leads, and resolution status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {(['all', 'In Progress', 'Under Review', 'Resolved'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setCaseTab(status)}
                className={`px-3 py-1.5 rounded-sm text-xs font-medium whitespace-nowrap ${
                  caseTab === status
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-low'
                }`}
              >
                {status === 'all' ? 'All Cases' : status}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowNewCaseForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-secondary text-white text-xs font-medium whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Log Case</span>
            </button>
          </div>
        </header>

        {showNewCaseForm && (
          <form
            onSubmit={handleSubmitCase}
            className="bg-light-surface border border-light-outline-variant rounded p-4 grid grid-cols-1 md:grid-cols-3 gap-3"
          >
            <div>
              <label className="block text-xs font-medium text-light-on-surface-variant mb-1">
                School
              </label>
              <select
                value={newCaseSchoolId}
                onChange={(e) => setNewCaseSchoolId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-low text-xs text-light-on-surface"
              >
                {SCHOOLS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.country})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-light-on-surface-variant mb-1">
                Case Title
              </label>
              <input
                type="text"
                required
                value={newCaseTitle}
                onChange={(e) => setNewCaseTitle(e.target.value)}
                placeholder="e.g., Grade 9 Attendance Recovery"
                className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-low text-xs text-light-on-surface"
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-xs font-medium text-light-on-surface-variant mb-1">
                  Action Summary
                </label>
                <input
                  type="text"
                  value={newCaseSummary}
                  onChange={(e) => setNewCaseSummary(e.target.value)}
                  placeholder="Counselor outreach & materials"
                  className="w-full px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-low text-xs text-light-on-surface"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-sm bg-light-primary text-light-on-primary text-xs font-medium whitespace-nowrap"
              >
                Save Case
              </button>
            </div>
          </form>
        )}

        <section className="bg-light-surface border border-light-outline-variant rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Case ID
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Intervention &amp; School
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Students
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Priority
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Update
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredCases.map((c) => (
                  <tr key={c.id} className="hover:bg-light-surface-low">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-light-on-surface whitespace-nowrap">
                      {c.id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-light-on-surface">{c.title}</p>
                      <p className="text-[11px] text-light-on-surface-variant">
                        {c.schoolName} · Lead: {c.lead} · {c.updatedAt}
                      </p>
                      <p className="text-xs text-light-on-surface-variant mt-0.5">{c.summary}</p>
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-light-on-surface">
                      {c.studentsAffected}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-xs text-[11px] font-semibold uppercase ${riskBadgeStyle(
                          c.priority
                        )}`}
                      >
                        {c.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-light-on-surface whitespace-nowrap">
                      {c.status}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Change status for ${c.id}`}
                        value={c.status}
                        onChange={(e) =>
                          onUpdateCaseStatus(
                            c.id,
                            e.target.value as InterventionCaseRecord['status']
                          )
                        }
                        className="px-2 py-1 rounded-sm border border-light-outline-variant bg-light-surface text-xs text-light-on-surface"
                      >
                        <option value="Under Review">Under Review</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // 5. Global Resource Map
  if (activeNav === 'resource-map') {
    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-light-secondary">
              RESOURCE INTELLIGENCE · CIRCULAR LOGISTICS
            </p>
            <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
              Global Resource Map
            </h1>
            <p className="text-sm text-light-on-surface-variant mt-1">
              Spatial view of surplus hubs, active shortages, and verified inter-school redistribution corridors.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('resource-redistribution')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-light-primary text-light-on-primary text-xs font-medium whitespace-nowrap shrink-0"
          >
            <span>Open Redistribution Engine</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </header>

        <GlobeViewport
          currentLayer={resourceLayer}
          onChangeLayer={setResourceLayer}
          countryFilter={countryFilter}
          onChangeCountryFilter={onChangeCountryFilter}
          riskFilter={resourceRiskFilter}
          onChangeRiskFilter={setResourceRiskFilter}
          selectedCountry={selectedCountry}
          selectedSchool={selectedSchool}
          onSelectCountry={onSelectCountry}
          onSelectSchool={onSelectSchool}
          onExploreCountrySchools={() => onNavigate('materials-inventory')}
        />
      </div>
    );
  }

  // 6. Materials Inventory
  if (activeNav === 'materials-inventory') {
    const filteredInv = inventory.filter((item) => {
      if (countryFilter !== 'all' && item.country !== countryFilter) return false;
      if (
        q &&
        !item.item.toLowerCase().includes(q) &&
        !item.schoolName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-light-secondary">
              RESOURCE INTELLIGENCE · SURPLUS CATALOG
            </p>
            <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
              Materials Inventory
            </h1>
            <p className="text-sm text-light-on-surface-variant mt-1">
              Verified reusable textbooks, devices, and lab kits cataloged at surplus schools.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('resource-redistribution')}
            className="px-3.5 py-2 rounded-sm bg-light-primary text-light-on-primary text-xs font-medium whitespace-nowrap shrink-0"
          >
            View Match Proposals ({matches.filter((m) => m.status === 'Proposed').length})
          </button>
        </header>

        <section className="bg-light-surface border border-light-outline-variant rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Batch ID
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Material Description
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Origin School
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Quantity
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Condition
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredInv.map((item) => (
                  <tr key={item.id} className="hover:bg-light-surface-low">
                    <td className="px-4 py-3 font-mono text-xs text-light-on-surface">{item.id}</td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-light-on-surface">{item.item}</p>
                      <p className="text-[11px] text-light-on-surface-variant">{item.category}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-light-on-surface-variant">
                      {item.schoolName} ({item.country})
                    </td>
                    <td className="px-4 py-3 text-sm tabular-nums text-light-on-surface">
                      {item.quantity}
                    </td>
                    <td className="px-4 py-3 text-xs text-light-on-surface-variant">
                      {item.condition}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-light-secondary">
                      {item.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // 7. Resource Redistribution
  if (activeNav === 'resource-redistribution') {
    const filteredMatches = matches.filter(
      (m) => countryFilter === 'all' || m.fromCountry === countryFilter || m.toCountry === countryFilter
    );
    return (
      <div className="flex flex-col gap-6">
        <header>
          <p className="font-mono text-xs text-light-secondary">
            RESOURCE INTELLIGENCE · CIRCULAR MATCHING ENGINE
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
            Resource Redistribution
          </h1>
          <p className="text-sm text-light-on-surface-variant mt-1">
            Approve surplus-to-shortage transfer matches and confirm receipt to update network recovery metrics.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-3">
          {filteredMatches.map((m) => (
            <article
              key={m.id}
              className="bg-light-surface border border-light-outline-variant rounded p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-light-secondary">#{m.id}</span>
                  <span className="text-light-outline">·</span>
                  <span className="font-semibold text-light-on-surface">{m.material}</span>
                  <span className="text-light-outline">·</span>
                  <span className="font-mono text-light-tertiary tabular-nums">
                    {m.fitScore}% fit
                  </span>
                </div>
                <p className="text-xs text-light-on-surface-variant">
                  From <strong className="text-light-on-surface">{m.fromSchool}</strong> ({m.fromCountry}) to{' '}
                  <strong className="text-light-on-surface">{m.toSchool}</strong> ({m.toCountry})
                </p>
                <p className="text-xs text-light-on-surface-variant tabular-nums">
                  Est. procurement avoided: ${m.estimatedSavingsUsd.toLocaleString()} · {m.co2AvoidedKg} kg CO2e avoided
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`px-2.5 py-1 rounded-xs text-[11px] font-semibold uppercase ${
                    m.status === 'Confirmed'
                      ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                      : m.status === 'In Transit'
                      ? 'bg-light-secondary-container text-light-on-secondary-container'
                      : 'bg-light-warning-container text-light-on-warning-container'
                  }`}
                >
                  {m.status}
                </span>

                {m.status !== 'Confirmed' && (
                  <button
                    type="button"
                    onClick={() => onAdvanceMatch(m.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary text-xs font-medium hover:bg-navy-rail-elevated whitespace-nowrap"
                  >
                    <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {m.status === 'Proposed' ? 'Approve Dispatch' : 'Confirm Receipt'}
                    </span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  // 8. Resource Requests
  if (activeNav === 'resource-requests') {
    const filteredRequests = requests.filter(
      (r) => countryFilter === 'all' || r.country === countryFilter
    );
    return (
      <div className="flex flex-col gap-6">
        <header>
          <p className="font-mono text-xs text-light-secondary">
            RESOURCE INTELLIGENCE · INBOUND DEMAND
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
            Resource Requests
          </h1>
          <p className="text-sm text-light-on-surface-variant mt-1">
            Incoming material requests submitted by school administrators across the network.
          </p>
        </header>

        <section className="bg-light-surface border border-light-outline-variant rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Request ID
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Requesting School
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Item &amp; Quantity
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Urgency
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-light-surface-low">
                    <td className="px-4 py-3 font-mono text-xs text-light-on-surface">{req.id}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-light-on-surface">
                      {req.schoolName} ({req.country})
                    </td>
                    <td className="px-4 py-3 text-xs text-light-on-surface tabular-nums">
                      {req.quantity} × {req.itemNeeded}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-xs text-[11px] font-semibold uppercase ${riskBadgeStyle(
                          req.urgency
                        )}`}
                      >
                        {req.urgency}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-light-on-surface-variant">
                      {req.matchedStatus}
                    </td>
                    <td className="px-4 py-3">
                      {req.matchedStatus !== 'Fulfilled' ? (
                        <button
                          type="button"
                          onClick={() => onFulfillRequest(req.id)}
                          className="px-2.5 py-1 rounded-sm border border-light-outline-variant text-[11px] font-medium text-light-on-surface hover:bg-light-surface-container whitespace-nowrap"
                        >
                          {req.matchedStatus === 'Match Found' ? 'Confirm Match' : 'Allocate Reserve'}
                        </button>
                      ) : (
                        <span className="text-xs text-light-tertiary font-medium">Fulfilled</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // 9. Intervention Planner
  if (activeNav === 'intervention-planner') {
    const handleAdd = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newMilestoneTitle.trim()) return;
      onAddMilestone(newMilestoneTitle.trim(), newMilestoneCountry, newMilestoneDate);
      setNewMilestoneTitle('');
    };

    return (
      <div className="flex flex-col gap-6">
        <header>
          <p className="font-mono text-xs text-light-secondary">
            INTERVENTIONS &amp; ANALYTICS · TERM 3 SCHEDULE
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
            Intervention Planner
          </h1>
          <p className="text-sm text-light-on-surface-variant mt-1">
            Coordinate counselor milestones, shipment dispatches, and site readiness audits.
          </p>
        </header>

        <form
          onSubmit={handleAdd}
          className="bg-light-surface border border-light-outline-variant rounded p-4 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            required
            value={newMilestoneTitle}
            onChange={(e) => setNewMilestoneTitle(e.target.value)}
            placeholder="Add scheduled intervention or dispatch milestone..."
            className="flex-1 px-3 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-low text-xs text-light-on-surface"
          />
          <select
            value={newMilestoneCountry}
            onChange={(e) => setNewMilestoneCountry(e.target.value as CountryCode)}
            className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-low text-xs text-light-on-surface"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={newMilestoneDate}
            onChange={(e) => setNewMilestoneDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-sm border border-light-outline-variant bg-light-surface-low text-xs text-light-on-surface"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-sm bg-light-primary text-light-on-primary text-xs font-medium whitespace-nowrap"
          >
            Add Milestone
          </button>
        </form>

        <section className="bg-light-surface border border-light-outline-variant rounded divide-y divide-light-outline-variant">
          {milestones.map((m) => (
            <div
              key={m.id}
              className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-light-surface-low"
            >
              <label className="flex items-center gap-3 cursor-pointer min-w-0 flex-1">
                <input
                  type="checkbox"
                  checked={m.completed}
                  onChange={() => onToggleMilestone(m.id)}
                  className="rounded-xs border-light-outline-variant text-light-secondary focus:ring-cyan-glow"
                />
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      m.completed
                        ? 'line-through text-light-outline'
                        : 'text-light-on-surface'
                    }`}
                  >
                    {m.title}
                  </p>
                  <p className="text-xs text-light-on-surface-variant">
                    {m.country} · {m.category} · Owner: {m.owner}
                  </p>
                </div>
              </label>
              <span className="font-mono text-xs text-light-on-surface-variant tabular-nums whitespace-nowrap">
                {m.dueDate}
              </span>
            </div>
          ))}
        </section>
      </div>
    );
  }

  // 10. Sustainability Impact
  if (activeNav === 'retention-analytics') {
    const confirmedCo2 = matches
      .filter((m) => m.status === 'Confirmed')
      .reduce((sum, m) => sum + m.co2AvoidedKg, 12400);

    return (
      <div className="flex flex-col gap-6">
        <header>
          <p className="font-mono text-xs text-light-secondary">
            INTERVENTIONS &amp; ANALYTICS · CIRCULAR IMPACT
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
            Sustainability Impact
          </h1>
          <p className="text-sm text-light-on-surface-variant mt-1">
            Circular resource recovery, landfill diversion, and sustainability curriculum coverage across partner regions.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <article className="bg-light-surface border border-light-outline-variant rounded p-4">
            <p className="text-xs font-medium text-light-on-surface-variant">
              Estimated Procurement Cost Avoided
            </p>
            <p className="text-2xl font-semibold text-light-tertiary tabular-nums mt-1">
              $184,500
            </p>
            <p className="text-xs text-light-on-surface-variant mt-1">
              Verified on confirmed-receipt transfers
            </p>
          </article>
          <article className="bg-light-surface border border-light-outline-variant rounded p-4">
            <p className="text-xs font-medium text-light-on-surface-variant">
              Embodied Emissions Avoided (Est.)
            </p>
            <p className="text-2xl font-semibold text-light-secondary tabular-nums mt-1">
              {(confirmedCo2 / 1000).toFixed(1)} t CO2e
            </p>
            <p className="text-xs text-light-on-surface-variant mt-1">
              Paper, electronics &amp; shipping reuse
            </p>
          </article>
          <article className="bg-light-surface border border-light-outline-variant rounded p-4">
            <p className="text-xs font-medium text-light-on-surface-variant">
              Network Sustainability Curriculum
            </p>
            <p className="text-2xl font-semibold text-light-on-surface tabular-nums mt-1">
              75.6%
            </p>
            <p className="text-xs text-light-on-surface-variant mt-1">
              Weighted average across 30 schools
            </p>
          </article>
        </div>

        <section className="bg-light-surface border border-light-outline-variant rounded p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-light-tertiary" aria-hidden="true" />
            <h2 className="text-base font-semibold text-light-on-surface">
              Sustainability Education Coverage by Country
            </h2>
          </div>
          <div className="flex flex-col gap-3">
            {scopedCountries.map((c) => (
              <div key={c.code} className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-light-on-surface">{c.name}</span>
                  <span className="font-mono text-light-tertiary tabular-nums">
                    {c.sustainabilityCoverage}%
                  </span>
                </div>
                <div className="h-2.5 bg-light-surface-low rounded-xs overflow-hidden">
                  <div
                    className="bg-emerald-signal h-full"
                    style={{ width: `${c.sustainabilityCoverage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // 11. Data Sources
  if (activeNav === 'data-sources') {
    const handleSync = (id: string) => {
      setSyncingSourceId(id);
      window.setTimeout(() => {
        setSyncingSourceId(null);
        setLastSyncedMap((prev) => ({ ...prev, [id]: 'Just now' }));
      }, 650);
    };

    return (
      <div className="flex flex-col gap-6">
        <header>
          <p className="font-mono text-xs text-light-secondary">
            INTERVENTIONS &amp; ANALYTICS · TELEMETRY CONNECTORS
          </p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
            Data Sources
          </h1>
          <p className="text-sm text-light-on-surface-variant mt-1">
            Regional student information system (SIS) pipelines feeding anonymized synthetic demonstration metrics.
          </p>
        </header>

        <section className="bg-light-surface border border-light-outline-variant rounded divide-y divide-light-outline-variant">
          {DATA_SOURCE_PIPELINES.map((src) => (
            <div
              key={src.id}
              className="px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-light-on-surface">{src.name}</p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-light-tertiary">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {src.status}
                  </span>
                </div>
                <p className="text-xs text-light-on-surface-variant mt-0.5">
                  {src.region} · {src.records} · Cadence: {src.cadence} · Last sync:{' '}
                  {lastSyncedMap[src.id] || src.lastSync}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSync(src.id)}
                disabled={syncingSourceId === src.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-light-outline-variant text-xs font-medium text-light-on-surface hover:bg-light-surface-low whitespace-nowrap self-start sm:self-auto"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${syncingSourceId === src.id ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{syncingSourceId === src.id ? 'Syncing...' : 'Run Sync'}</span>
              </button>
            </div>
          ))}
        </section>
      </div>
    );
  }

  // 12. Users & Permissions
  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="font-mono text-xs text-light-secondary">
          INTERVENTIONS &amp; ANALYTICS · GOVERNANCE
        </p>
        <h1 className="text-2xl lg:text-3xl font-semibold text-light-on-surface mt-1">
          Users &amp; Permissions
        </h1>
        <p className="text-sm text-light-on-surface-variant mt-1">
          Manage role-based access across global administrators, regional coordinators, and school leads.
        </p>
      </header>

      <section className="bg-light-surface border border-light-outline-variant rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                  Member
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                  Region Scope
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                  Role
                </th>
                <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {teamMembers.map((member) => (
                <tr key={member.id} className="hover:bg-light-surface-low">
                  <td className="px-4 py-3">
                    <p className="text-xs font-semibold text-light-on-surface">{member.name}</p>
                    <p className="text-[11px] text-light-on-surface-variant">{member.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-light-on-surface-variant">
                    {member.region}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Role for ${member.name}`}
                      value={member.role}
                      onChange={(e) =>
                        setTeamMembers((prev) =>
                          prev.map((m) =>
                            m.id === member.id ? { ...m, role: e.target.value } : m
                          )
                        )
                      }
                      className="px-2 py-1 rounded-sm border border-light-outline-variant bg-light-surface text-xs text-light-on-surface"
                    >
                      <option value="Global Administrator">Global Administrator</option>
                      <option value="Regional Coordinator">Regional Coordinator</option>
                      <option value="Intervention Lead">Intervention Lead</option>
                      <option value="Resource Planner">Resource Planner</option>
                      <option value="Sustainability Auditor">Sustainability Auditor</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setTeamMembers((prev) =>
                          prev.map((m) =>
                            m.id === member.id ? { ...m, active: !m.active } : m
                          )
                        )
                      }
                      className={`px-2.5 py-1 rounded-xs text-[11px] font-semibold uppercase ${
                        member.active
                          ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                          : 'bg-light-surface-container text-light-on-surface-variant'
                      }`}
                    >
                      {member.active ? 'Active' : 'Suspended'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
