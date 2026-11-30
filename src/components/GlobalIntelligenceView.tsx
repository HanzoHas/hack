import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Radar, Info, FlaskConical } from 'lucide-react';
import type {
  CountryCode,
  CountryRecord,
  InterventionCaseRecord,
  LayerKey,
  ReportingPeriodId,
  RedistributionMatch,
  SchoolRecord,
} from '../data/types';
import { REPORTING_PERIODS } from '../data/types';
import { EmptyDatasetState } from './EmptyDatasetState';
import { GlobeViewport } from './GlobeViewport';

interface GlobalIntelligenceViewProps {
  searchQuery: string;
  countryFilter: CountryCode | 'all';
  onChangeCountryFilter: (country: CountryCode | 'all') => void;
  reportingPeriod: ReportingPeriodId;
  countries: CountryRecord[];
  schools: SchoolRecord[];
  selectedCountry: CountryRecord | null;
  selectedSchool: SchoolRecord | null;
  onSelectCountry: (country: CountryRecord) => void;
  onSelectSchool: (school: SchoolRecord) => void;
  cases: InterventionCaseRecord[];
  matches: RedistributionMatch[];
  onOpenSchoolCases: (schoolId: string) => void;
}

export const GlobalIntelligenceView: React.FC<GlobalIntelligenceViewProps> = ({
  searchQuery,
  countryFilter,
  onChangeCountryFilter,
  reportingPeriod,
  countries,
  schools,
  selectedCountry,
  selectedSchool,
  onSelectCountry,
  onSelectSchool,
  cases,
  matches,
  onOpenSchoolCases,
}) => {
  if (!selectedCountry) return <EmptyDatasetState />;
  const [currentLayer, setCurrentLayer] = useState<LayerKey>('dropout_risk');
  const [riskFilter, setRiskFilter] = useState<'all' | 'high' | 'medium'>('all');
  const [directoryTab, setDirectoryTab] = useState<'countries' | 'schools'>('countries');
  const [openKpiInfo, setOpenKpiInfo] = useState<string | null>(null);
  const directoryRef = useRef<HTMLElement>(null);
  const globeSectionAnchorRef = useRef<HTMLDivElement>(null);

  const periodMeta =
    REPORTING_PERIODS.find((p) => p.id === reportingPeriod) || REPORTING_PERIODS[0];

  const scopedCountries = countries.filter(
    (c) => countryFilter === 'all' || c.code === countryFilter
  );
  const scopedSchools = schools.filter(
    (s) => countryFilter === 'all' || s.country === countryFilter
  );

  const totalStudents = scopedCountries.reduce((sum, c) => sum + c.studentsMonitored, 0);
  const totalFlagged = scopedCountries.reduce((sum, c) => sum + c.flaggedCount, 0);
  const totalSchools = scopedSchools.length;
  const scopedCases = cases.filter(
    (c) => (countryFilter === 'all' || c.country === countryFilter) && c.status !== 'Resolved'
  );
  const inProgressCount = scopedCases.filter((c) => c.status === 'In Progress').length;
  const reviewCount = scopedCases.filter((c) => c.status === 'Under Review').length;
  const totalMaterials = scopedCountries.reduce((sum, c) => sum + c.reusableMaterials, 0);

  // Base confirmed recovery + dynamically confirmed matches
  const baseRecovered = countryFilter === 'all' ? 184500 : Math.round((totalMaterials / 14680) * 184500);
  const confirmedExtraSavings = matches
    .filter((m) => m.id !== 'TR-09' && m.status === 'Confirmed')
    .filter((m) => countryFilter === 'all' || m.toCountry === countryFilter)
    .reduce((sum, m) => sum + m.estimatedSavingsUsd, 0);
  const adjustedRecovered = Math.round(
    (baseRecovered + confirmedExtraSavings) * periodMeta.recoveredMultiplier
  );

  const query = searchQuery.trim().toLowerCase();
  const filteredCountries = scopedCountries.filter((c) =>
    c.name.toLowerCase().includes(query)
  );
  const filteredSchools = scopedSchools.filter(
    (s) =>
      s.name.toLowerCase().includes(query) ||
      s.region.toLowerCase().includes(query) ||
      s.id.toLowerCase().includes(query)
  );

  const handleExportCsv = () => {
    const header = [
      'School ID',
      'School Name',
      'Country',
      'Region',
      'Students',
      'Attendance %',
      'Risk Level',
      'Reusable Materials',
      'Reported Shortages',
      'Active Interventions',
    ];
    const rows = filteredSchools.map((s) => [
      s.id,
      `"${s.name}"`,
      s.country,
      `"${s.region}"`,
      s.students,
      s.attendance,
      s.risk,
      s.materials,
      `"${s.shortages}"`,
      s.interventions,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `learnflow-network-${countryFilter}-${reportingPeriod}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFocusPriorityRisk = () => {
    setCurrentLayer('dropout_risk');
    setRiskFilter('high');
    const targetSchool =
      filteredSchools.find((s) => s.risk === 'high') ||
      schools.find((s) => s.risk === 'high') ||
      schools[0];
    onSelectSchool(targetSchool);
    globeSectionAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleExploreCountry = (code: CountryCode) => {
    onChangeCountryFilter(code);
    setDirectoryTab('schools');
    directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const kpiCards = [
    {
      id: 'students',
      label: 'Total students monitored',
      value: totalStudents.toLocaleString(),
      delta: periodMeta.attendanceDelta,
      deltaClass: 'text-light-tertiary',
      valueClass: 'text-light-on-surface',
      strokeClass: 'text-light-secondary',
      points: '2,20 14,17 26,15 38,11 50,8 62,4',
      info: `Total synthetic student enrollments tracked across ${totalSchools} network schools.`,
    },
    {
      id: 'intervention',
      label: 'Students requiring intervention',
      value: totalFlagged.toLocaleString(),
      delta: periodMeta.riskDelta,
      deltaClass: 'text-light-tertiary',
      valueClass: 'text-light-error',
      strokeClass: 'text-light-error',
      points: '2,6 14,8 26,12 38,10 50,15 62,18',
      info: 'Students flagged by early-warning attendance and academic indicators for counselor review.',
    },
    {
      id: 'schools',
      label: 'Schools in the network',
      value: String(totalSchools),
      delta: `${scopedCountries.length} ${scopedCountries.length === 1 ? 'country' : 'countries'} · ${scopedCountries.length * 2} regions`,
      deltaClass: 'text-light-on-surface-variant',
      valueClass: 'text-light-on-surface',
      strokeClass: 'text-light-secondary',
      points: '2,18 14,18 26,14 38,14 50,10 62,6',
      info: 'Active partner schools participating in LEARNFLOW telemetry and resource redistribution.',
    },
    {
      id: 'cases',
      label: 'Active intervention cases',
      value: String(scopedCases.length),
      delta: `${inProgressCount} in progress · ${reviewCount} review`,
      deltaClass: 'text-light-on-surface-variant',
      valueClass: 'text-light-on-surface',
      strokeClass: 'text-light-warning',
      points: '2,16 14,12 26,14 38,9 50,11 62,7',
      info: 'Coordinated support plans currently in review, resource assignment, or active delivery.',
    },
    {
      id: 'materials',
      label: 'Materials available for reuse',
      value: totalMaterials.toLocaleString(),
      delta: '+1,240 verified this month',
      deltaClass: 'text-light-tertiary',
      valueClass: 'text-light-secondary',
      strokeClass: 'text-light-secondary',
      points: '2,19 14,15 26,16 38,11 50,9 62,5',
      info: 'Verified surplus textbooks, devices, and lab kits ready for redistribution.',
    },
    {
      id: 'recovered',
      label: 'Resources recovered (est.)',
      value: `$${(adjustedRecovered / 1000).toFixed(1)}k`,
      delta: 'Confirmed receipt only',
      deltaClass: 'text-light-tertiary',
      valueClass: 'text-light-tertiary',
      strokeClass: 'text-light-tertiary',
      points: '2,21 14,18 26,14 38,12 50,7 62,3',
      info: 'Estimated procurement cost avoided from confirmed-receipt resource transfers.',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs bg-light-secondary-container text-light-on-secondary-container font-medium">
              <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
              Synthetic Demo Data · Illustrative Prototype
            </span>
            <span className="font-mono text-xs text-light-outline">
              {scopedCountries.length} {scopedCountries.length === 1 ? 'Country' : 'Countries'} ·{' '}
              {scopedCountries.length * 2} Regions · {totalSchools} Schools
            </span>
          </div>
          <h1 className="text-2xl lg:text-[32px] lg:leading-[40px] font-semibold tracking-tight text-light-on-surface text-balance">
            Global Education Intelligence
          </h1>
          <p className="text-sm text-light-on-surface-variant mt-1 max-w-prose">
            Monitor educational vulnerabilities, resource distribution and intervention outcomes across your network.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-sm bg-light-surface border border-light-outline-variant text-light-on-surface text-[13px] font-medium hover:bg-light-surface-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export Network CSV</span>
          </button>

          <button
            type="button"
            onClick={handleFocusPriorityRisk}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-sm bg-light-primary text-light-on-primary text-[13px] font-medium hover:bg-navy-rail-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow whitespace-nowrap shrink-0"
          >
            <Radar className="w-4 h-4" aria-hidden="true" />
            <span>Focus Priority Risk</span>
          </button>
        </div>
      </section>

      {/* 6 Executive KPI Cards */}
      <section
        aria-label="Network Key Performance Indicators"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 items-stretch"
      >
        {kpiCards.map((kpi, idx) => (
          <motion.article
            key={kpi.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.22,
              delay: idx * 0.04,
              ease: [0.16, 1, 0.3, 1],
            }}
            whileHover={{ y: -2, transition: { duration: 0.14 } }}
            className="relative h-full bg-light-surface border border-light-outline-variant rounded p-4 flex flex-col justify-between gap-2.5 transition-shadow hover:shadow-sm"
          >
            <header className="flex items-start justify-between gap-1.5">
              <h2 className="text-xs font-medium text-light-on-surface-variant">
                {kpi.label}
              </h2>
              <button
                type="button"
                onClick={() => setOpenKpiInfo((prev) => (prev === kpi.id ? null : kpi.id))}
                title={kpi.info}
                aria-label={`Metric info: ${kpi.label}`}
                aria-expanded={openKpiInfo === kpi.id}
                className="text-light-outline hover:text-light-on-surface shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow rounded-xs"
              >
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </header>

            <AnimatePresence>
              {openKpiInfo === kpi.id && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="p-2 rounded-sm bg-light-surface-low border border-light-outline-variant text-[11px] text-light-on-surface-variant"
                >
                  {kpi.info}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-end justify-between gap-2">
              <motion.p
                key={kpi.value}
                initial={{ opacity: 0.6, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className={`text-2xl font-semibold tabular-nums ${kpi.valueClass}`}
              >
                {kpi.value}
              </motion.p>
              <svg
                className={`w-16 h-6 shrink-0 ${kpi.strokeClass}`}
                viewBox="0 0 64 24"
                fill="none"
                aria-hidden="true"
              >
                <motion.polyline
                  points={kpi.points}
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0.25 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.75, delay: 0.12 + idx * 0.05, ease: 'easeOut' }}
                />
              </svg>
            </div>

            <p className={`text-xs tabular-nums ${kpi.deltaClass}`}>{kpi.delta}</p>
          </motion.article>
        ))}
      </section>

      {/* Interactive 3D World Map Section */}
      <div ref={globeSectionAnchorRef}>
        <GlobeViewport
          currentLayer={currentLayer}
          onChangeLayer={setCurrentLayer}
          countryFilter={countryFilter}
          onChangeCountryFilter={onChangeCountryFilter}
          riskFilter={riskFilter}
          onChangeRiskFilter={setRiskFilter}
          countries={countries}
          schools={schools}
          matches={matches}
          selectedCountry={selectedCountry}
          selectedSchool={selectedSchool}
          onSelectCountry={onSelectCountry}
          onSelectSchool={onSelectSchool}
          onExploreCountrySchools={handleExploreCountry}
          onOpenInterventions={onOpenSchoolCases}
        />
      </div>

      {/* Accessible Searchable Country & School Directory */}
      <section
        ref={directoryRef}
        aria-label="Accessible Country and School Intelligence Directory"
        className="bg-light-surface border border-light-outline-variant rounded overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-light-on-surface">
              Network Countries &amp; Schools Directory
            </h2>
            <p className="text-xs text-light-on-surface-variant">
              Keyboard-accessible alternative to the 3D globe. Select any row to center the globe and open its intelligence panel.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDirectoryTab('countries')}
              className={`px-3 py-1.5 rounded-sm text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                directoryTab === 'countries'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-low text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container'
              }`}
            >
              Countries ({filteredCountries.length})
            </button>
            <button
              type="button"
              onClick={() => setDirectoryTab('schools')}
              className={`px-3 py-1.5 rounded-sm text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                directoryTab === 'schools'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-low text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container'
              }`}
            >
              Schools ({filteredSchools.length})
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {directoryTab === 'countries' ? (
            <motion.div
              key="countries-table"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="overflow-x-auto"
            >
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Country
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Schools
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Students
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Retention Est.
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Flagged Risk
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Reusable Materials
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredCountries.map((c) => (
                  <tr
                    key={c.code}
                    className={`hover:bg-light-surface-low transition-colors ${
                      !selectedSchool && selectedCountry.code === c.code
                        ? 'bg-light-surface-low/80'
                        : ''
                    }`}
                  >
                    <td className="px-4 py-3 text-[13px] font-semibold text-light-on-surface">
                      {c.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-light-on-surface tabular-nums">
                      {c.schoolsCount}
                    </td>
                    <td className="px-4 py-3 text-sm text-light-on-surface tabular-nums">
                      {c.studentsMonitored.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-sm text-light-tertiary tabular-nums">
                      {c.retentionEst}%
                    </td>
                    <td className="px-4 py-3 text-sm text-light-warning tabular-nums">
                      {c.flaggedCount}
                    </td>
                    <td className="px-4 py-3 text-sm text-light-secondary tabular-nums">
                      {c.reusableMaterials.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCountry(c);
                          globeSectionAnchorRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'nearest',
                          });
                        }}
                        className="px-2.5 py-1 rounded-sm border border-light-outline-variant text-[11px] font-medium text-light-on-surface hover:bg-light-surface-container whitespace-nowrap"
                      >
                        Focus Globe
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredCountries.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-xs text-light-on-surface-variant">
                      No countries match "{searchQuery}". Clear search to view all 5 network countries.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            </motion.div>
          ) : (
            <motion.div
              key="schools-table"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="overflow-x-auto max-h-96 overflow-y-auto"
            >
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-low border-b border-light-outline-variant sticky top-0 z-10">
                <tr>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    School Name
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Location
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Students
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Attendance
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Risk Level
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Surplus / Shortage
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium text-light-on-surface-variant">
                    Inspect
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredSchools.map((s) => {
                  const riskBadge =
                    s.risk === 'high'
                      ? 'bg-light-error-container text-light-on-error-container'
                      : s.risk === 'medium'
                      ? 'bg-light-warning-container text-light-on-warning-container'
                      : 'bg-light-tertiary-container text-light-on-tertiary-container';
                  return (
                    <tr
                      key={s.id}
                      className={`hover:bg-light-surface-low transition-colors ${
                        selectedSchool?.id === s.id ? 'bg-light-surface-low/90' : ''
                      }`}
                    >
                      <td className="px-4 py-3 text-[13px] font-semibold text-light-on-surface">
                        {s.name}
                      </td>
                      <td className="px-4 py-3 text-xs text-light-on-surface-variant">
                        {s.region}, {s.country}
                      </td>
                      <td className="px-4 py-3 text-sm text-light-on-surface tabular-nums">
                        {s.students.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-light-on-surface tabular-nums">
                        {s.attendance}%
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-xs text-[11px] font-semibold uppercase ${riskBadge}`}
                        >
                          {s.risk}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-light-on-surface-variant">
                        {s.materials} avail · {s.shortages}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSchool(s);
                            globeSectionAnchorRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'nearest',
                            });
                          }}
                          className="px-2.5 py-1 rounded-sm border border-light-outline-variant text-[11px] font-medium text-light-on-surface hover:bg-light-surface-container whitespace-nowrap"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredSchools.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-xs text-light-on-surface-variant">
                      No schools match "{searchQuery}" under the active country filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
};
