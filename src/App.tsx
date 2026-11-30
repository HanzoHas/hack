import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '../convex/_generated/api';
import type {
  CountryCode,
  CountryRecord,
  InterventionCaseRecord,
  MaterialInventoryItem,
  NavSectionId,
  NotificationAlert,
  OrganizationId,
  PlannerMilestone,
  RedistributionMatch,
  ReportingPeriodId,
  ResourceRequestRecord,
  SchoolRecord,
} from './data/types';
import { ORGANIZATIONS } from './data/types';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { GlobalIntelligenceView } from './components/GlobalIntelligenceView';
import { IntelligenceViews } from './components/IntelligenceViews';
import { toCountryRecords } from './lib/indicators/toCountryRecords';

const withId = <T extends { externalId: string }>(row: T) => ({ ...row, id: row.externalId });

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSectionId>('global-intelligence');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [organization, setOrganization] = useState<OrganizationId>('global');
  const [countryFilter, setCountryFilter] = useState<CountryCode | 'all'>('all');
  const [reportingPeriod, setReportingPeriod] = useState<ReportingPeriodId>('term3');
  const [searchQuery, setSearchQuery] = useState('');

  const defaultYear = useQuery(api.countryIndicators.defaultYear);
  const years = useQuery(api.countryIndicators.listYears);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  useEffect(() => {
    if (selectedYear == null && defaultYear != null) {
      setSelectedYear(defaultYear);
    }
  }, [defaultYear, selectedYear]);

  const indicatorRows = useQuery(
    api.countryIndicators.listByYear,
    selectedYear != null ? { year: selectedYear } : 'skip'
  );

  const countries = useMemo(
    () => (indicatorRows ? toCountryRecords(indicatorRows) : []),
    [indicatorRows]
  );

  const schoolRows = useQuery(api.operational.listSchools) ?? [];
  const caseRows = useQuery(api.operational.listInterventionCases) ?? [];
  const inventoryRows = useQuery(api.operational.listMaterialInventory) ?? [];
  const matchRows = useQuery(api.operational.listRedistributionMatches) ?? [];
  const requestRows = useQuery(api.operational.listResourceRequests) ?? [];
  const milestoneRows = useQuery(api.operational.listPlannerMilestones) ?? [];
  const notificationRows = useQuery(api.operational.listNotifications) ?? [];
  const schools = useMemo(() => schoolRows.map(withId) as SchoolRecord[], [schoolRows]);
  const [selectedCountry, setSelectedCountry] = useState<CountryRecord | null>(null);
  const [selectedSchool, setSelectedSchool] = useState<SchoolRecord | null>(null);

  useEffect(() => {
    if (countries.length === 0) {
      setSelectedCountry(null);
      return;
    }
    setSelectedCountry((prev) => {
      if (prev && countries.some((c) => c.code === prev.code)) {
        return countries.find((c) => c.code === prev.code) ?? countries[0];
      }
      if (countryFilter !== 'all') {
        return countries.find((c) => c.code === countryFilter) ?? countries[0];
      }
      return countries[0];
    });
  }, [countries, countryFilter]);

  const notifications = useMemo(() => notificationRows.map(withId) as NotificationAlert[], [notificationRows]);
  const cases = useMemo(() => caseRows.map(withId) as InterventionCaseRecord[], [caseRows]);
  const inventory = useMemo(() => inventoryRows.map(withId) as MaterialInventoryItem[], [inventoryRows]);
  const matches = useMemo(() => matchRows.map(withId) as RedistributionMatch[], [matchRows]);
  const requests = useMemo(() => requestRows.map(withId) as ResourceRequestRecord[], [requestRows]);
  const milestones = useMemo(() => milestoneRows.map(withId) as PlannerMilestone[], [milestoneRows]);
  const updateCaseStatus = useMutation(api.operational.updateCaseStatus);
  const advanceMatch = useMutation(api.operational.advanceMatch);
  const fulfillRequest = useMutation(api.operational.fulfillRequest);
  const toggleMilestone = useMutation(api.operational.toggleMilestone);
  const markNotificationsRead = useMutation(api.operational.markNotificationsRead);

  const handleOrganizationChange = (orgId: OrganizationId) => {
    setOrganization(orgId);
    const org = ORGANIZATIONS.find((o) => o.id === orgId);
    const nextCountryCode = org?.countryFilter ?? 'all';
    setCountryFilter(nextCountryCode);
    if (nextCountryCode !== 'all') {
      const targetCountry = countries.find((c) => c.code === nextCountryCode);
      if (targetCountry) {
        setSelectedCountry(targetCountry);
        setSelectedSchool(null);
      }
    }
  };

  const handleCountryFilterChange = (code: CountryCode | 'all') => {
    setCountryFilter(code);
    if (code !== 'all') {
      const target = countries.find((c) => c.code === code);
      if (target) {
        setSelectedCountry(target);
        setSelectedSchool(null);
      }
    }
  };

  const handleSelectCountry = (c: CountryRecord) => {
    setSelectedCountry(c);
    setSelectedSchool(null);
  };

  const handleSelectSchool = (s: SchoolRecord) => {
    setSelectedSchool(s);
    const parent = countries.find((c) => c.code === s.country);
    if (parent) setSelectedCountry(parent);
  };

  const handleMarkAllRead = () => {
    void markNotificationsRead({});
  };

  const handleSelectNotification = (alert: NotificationAlert) => {
    if (alert.targetSchoolId) {
      const school = schools.find((s) => s.id === alert.targetSchoolId);
      if (school) handleSelectSchool(school);
    }
    setActiveNav(alert.targetView);
  };

  const handleUpdateCaseStatus = (id: string, status: InterventionCaseRecord['status']) => {
    void updateCaseStatus({ id: id as any, status });
  };

  const handleCreateCase = (schoolId: string, title: string, summary: string) => {
    const school = schools.find((s) => s.id === schoolId);
    if (!school) return;
    const nextNum = cases.length + 1;
    const newCase: InterventionCaseRecord = {
      id: `CASE-${String(nextNum).padStart(2, '0')}`,
      title,
      schoolId: school.id,
      schoolName: school.name,
      country: school.country,
      studentsAffected: 12,
      priority: school.risk,
      status: 'Under Review',
      lead: 'Unassigned',
      updatedAt: 'Just now',
      summary,
    };
    void newCase;
  };

  const handleAdvanceMatch = (id: string) => {
    void advanceMatch({ id: id as any });
  };

  const handleFulfillRequest = (id: string) => {
    void fulfillRequest({ id: id as any });
  };

  const handleToggleMilestone = (id: string) => {
    void toggleMilestone({ id: id as any });
  };

  const handleAddMilestone = (title: string, country: CountryCode, dueDate: string) => {
    void title;
    void country;
    void dueDate;
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex bg-light-background text-light-on-background">
        <a
          href="#main-content"
          className="sr-only bg-light-primary text-light-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-sm text-xs font-medium"
        >
          Skip to main intelligence workspace
        </a>

        <Sidebar
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          organization={organization}
          onChangeOrganization={handleOrganizationChange}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <TopBar
            activeNav={activeNav}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            reportingPeriod={reportingPeriod}
            onReportingPeriodChange={setReportingPeriod}
            notifications={notifications}
            onMarkAllRead={handleMarkAllRead}
            onSelectNotification={handleSelectNotification}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
          />

          <main id="main-content" className="flex-1 p-4 lg:p-6 flex flex-col gap-6">
            {years && years.length > 0 && selectedYear != null && (
              <div className="flex items-center gap-2 self-end">
                <label htmlFor="indicator-year" className="text-xs text-light-on-surface-variant">
                  Indicator year
                </label>
                <select
                  id="indicator-year"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="px-2 py-1 rounded-sm border border-light-outline-variant bg-light-surface text-xs"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeNav}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-6"
              >
                {activeNav === 'global-intelligence' ? (
                  <GlobalIntelligenceView
                    searchQuery={searchQuery}
                    countryFilter={countryFilter}
                    onChangeCountryFilter={handleCountryFilterChange}
                    reportingPeriod={reportingPeriod}
                    countries={countries}
                    schools={schools}
                    selectedCountry={selectedCountry}
                    selectedSchool={selectedSchool}
                    onSelectCountry={handleSelectCountry}
                    onSelectSchool={handleSelectSchool}
                    cases={cases}
                    matches={matches}
                    onOpenSchoolCases={(schoolId) => {
                      const school = schools.find((s) => s.id === schoolId);
                      if (school) handleSelectSchool(school);
                      setActiveNav('intervention-cases');
                    }}
                  />
                ) : (
                  <IntelligenceViews
                    activeNav={activeNav}
                    searchQuery={searchQuery}
                    countryFilter={countryFilter}
                    onChangeCountryFilter={handleCountryFilterChange}
                    countries={countries}
                    schools={schools}
                    selectedCountry={selectedCountry}
                    selectedSchool={selectedSchool}
                    onSelectCountry={handleSelectCountry}
                    onSelectSchool={handleSelectSchool}
                    onNavigate={setActiveNav}
                    cases={cases}
                    onUpdateCaseStatus={handleUpdateCaseStatus}
                    onCreateCase={handleCreateCase}
                    inventory={inventory}
                    matches={matches}
                    onAdvanceMatch={handleAdvanceMatch}
                    requests={requests}
                    onFulfillRequest={handleFulfillRequest}
                    milestones={milestones}
                    onToggleMilestone={handleToggleMilestone}
                    onAddMilestone={handleAddMilestone}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
