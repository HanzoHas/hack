import { useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  COUNTRIES,
  CountryCode,
  CountryRecord,
  INITIAL_CASES,
  INITIAL_INVENTORY,
  INITIAL_MATCHES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PLANNER_MILESTONES,
  INITIAL_REQUESTS,
  InterventionCaseRecord,
  NavSectionId,
  NotificationAlert,
  ORGANIZATIONS,
  OrganizationId,
  ReportingPeriodId,
  SCHOOLS,
  SchoolRecord,
} from './data/networkData';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { GlobalIntelligenceView } from './components/GlobalIntelligenceView';
import { IntelligenceViews } from './components/IntelligenceViews';

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSectionId>('global-intelligence');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [organization, setOrganization] = useState<OrganizationId>('global');
  const [countryFilter, setCountryFilter] = useState<CountryCode | 'all'>('all');
  const [reportingPeriod, setReportingPeriod] = useState<ReportingPeriodId>('term3');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedCountry, setSelectedCountry] = useState<CountryRecord>(COUNTRIES[0]);
  const [selectedSchool, setSelectedSchool] = useState<SchoolRecord | null>(null);

  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [cases, setCases] = useState(INITIAL_CASES);
  const [inventory] = useState(INITIAL_INVENTORY);
  const [matches, setMatches] = useState(INITIAL_MATCHES);
  const [requests, setRequests] = useState(INITIAL_REQUESTS);
  const [milestones, setMilestones] = useState(INITIAL_PLANNER_MILESTONES);

  const handleOrganizationChange = (orgId: OrganizationId) => {
    setOrganization(orgId);
    const org = ORGANIZATIONS.find((o) => o.id === orgId);
    const nextCountryCode = org?.countryFilter ?? 'all';
    setCountryFilter(nextCountryCode);
    if (nextCountryCode !== 'all') {
      const targetCountry = COUNTRIES.find((c) => c.code === nextCountryCode);
      if (targetCountry) {
        setSelectedCountry(targetCountry);
        setSelectedSchool(null);
      }
    }
  };

  const handleCountryFilterChange = (code: CountryCode | 'all') => {
    setCountryFilter(code);
    if (code !== 'all') {
      const target = COUNTRIES.find((c) => c.code === code);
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
    const parent = COUNTRIES.find((c) => c.code === s.country);
    if (parent) setSelectedCountry(parent);
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleSelectNotification = (alert: NotificationAlert) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === alert.id ? { ...n, read: true } : n))
    );
    if (alert.targetSchoolId) {
      const school = SCHOOLS.find((s) => s.id === alert.targetSchoolId);
      if (school) handleSelectSchool(school);
    }
    setActiveNav(alert.targetView);
  };

  const handleUpdateCaseStatus = (id: string, status: InterventionCaseRecord['status']) => {
    setCases((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status, updatedAt: 'Just now' } : c))
    );
  };

  const handleCreateCase = (schoolId: string, title: string, summary: string) => {
    const school = SCHOOLS.find((s) => s.id === schoolId) || SCHOOLS[0];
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
      lead: 'Dr. Elena Rostova',
      updatedAt: 'Just now',
      summary,
    };
    setCases((prev) => [newCase, ...prev]);
  };

  const handleAdvanceMatch = (id: string) => {
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const nextStatus = m.status === 'Proposed' ? 'In Transit' : 'Confirmed';
        return { ...m, status: nextStatus };
      })
    );
  };

  const handleFulfillRequest = (id: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, matchedStatus: 'Fulfilled' } : r))
    );
  };

  const handleToggleMilestone = (id: string) => {
    setMilestones((prev) =>
      prev.map((m) => (m.id === id ? { ...m, completed: !m.completed } : m))
    );
  };

  const handleAddMilestone = (title: string, country: CountryCode, dueDate: string) => {
    setMilestones((prev) => [
      {
        id: `PLN-${String(prev.length + 1).padStart(2, '0')}`,
        title,
        country,
        dueDate,
        owner: 'Dr. Elena Rostova',
        category: 'Counseling',
        completed: false,
      },
      ...prev,
    ]);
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
                  selectedCountry={selectedCountry}
                  selectedSchool={selectedSchool}
                  onSelectCountry={handleSelectCountry}
                  onSelectSchool={handleSelectSchool}
                  cases={cases}
                  matches={matches}
                  onOpenSchoolCases={(schoolId) => {
                    const school = SCHOOLS.find((s) => s.id === schoolId);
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
