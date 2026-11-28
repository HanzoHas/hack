import React from 'react';
import {
  Globe,
  TrendingUp,
  AlertTriangle,
  Users,
  BarChart3,
  UserCheck,
  Map,
  Package,
  ArrowLeftRight,
  FileSpreadsheet,
  CalendarClock,
  Leaf,
  Database,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { NavSectionId, OrganizationId, ORGANIZATIONS } from '../data/networkData';

export interface NavItemConfig {
  id: NavSectionId;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_GROUPS: { group: string; items: NavItemConfig[] }[] = [
  {
    group: 'Overview',
    items: [
      { id: 'global-intelligence', label: 'Global Intelligence', group: 'Overview', icon: Globe },
      { id: 'education-insights', label: 'Education Insights', group: 'Overview', icon: TrendingUp },
    ],
  },
  {
    group: 'Student Intelligence',
    items: [
      { id: 'early-warning', label: 'Early Warning System', group: 'Student Intelligence', icon: AlertTriangle },
      { id: 'student-directory', label: 'Student Directory', group: 'Student Intelligence', icon: Users },
      { id: 'risk-analysis', label: 'Risk Analysis', group: 'Student Intelligence', icon: BarChart3 },
      { id: 'intervention-cases', label: 'Intervention Cases', group: 'Student Intelligence', icon: UserCheck },
    ],
  },
  {
    group: 'Resource Intelligence',
    items: [
      { id: 'resource-map', label: 'Global Resource Map', group: 'Resource Intelligence', icon: Map },
      { id: 'materials-inventory', label: 'Materials Inventory', group: 'Resource Intelligence', icon: Package },
      { id: 'resource-redistribution', label: 'Resource Redistribution', group: 'Resource Intelligence', icon: ArrowLeftRight },
      { id: 'resource-requests', label: 'Resource Requests', group: 'Resource Intelligence', icon: FileSpreadsheet },
    ],
  },
  {
    group: 'Interventions & Analytics',
    items: [
      { id: 'intervention-planner', label: 'Intervention Planner', group: 'Interventions & Analytics', icon: CalendarClock },
      { id: 'retention-analytics', label: 'Sustainability Impact', group: 'Interventions & Analytics', icon: Leaf },
      { id: 'data-sources', label: 'Data Sources', group: 'Interventions & Analytics', icon: Database },
      { id: 'settings', label: 'Users & Permissions', group: 'Interventions & Analytics', icon: ShieldCheck },
    ],
  },
];

interface SidebarProps {
  activeNav: NavSectionId;
  onSelectNav: (id: NavSectionId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  organization: OrganizationId;
  onChangeOrganization: (org: OrganizationId) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  organization,
  onChangeOrganization,
}) => {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-navy-rail/70 z-40 lg:hidden"
          aria-hidden="true"
          onClick={onCloseMobile}
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-navy-rail text-dark-on-surface border-r border-navy-rail-border flex flex-col justify-between transition-[width,transform] duration-200 ease-out shrink-0 ${
          collapsed ? 'lg:w-[68px]' : 'lg:w-64'
        } w-64 ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header & Collapse Toggle */}
          <div className="h-14 px-4 border-b border-navy-rail-border flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onSelectNav('global-intelligence');
                onCloseMobile();
              }}
              className="flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow rounded-sm"
            >
              <div className="w-7 h-7 rounded-sm bg-cyan-glow/15 border border-cyan-glow/40 flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4 text-cyan-glow" aria-hidden="true" />
              </div>
              {!collapsed && (
                <span className="text-[15px] font-semibold text-dark-on-surface tracking-tight whitespace-nowrap truncate">
                  LEARNFLOW
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand navigation sidebar' : 'Collapse navigation sidebar'}
              title={collapsed ? 'Expand navigation' : 'Collapse navigation'}
              className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-navy-rail-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow shrink-0"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-7 h-7 rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Organization Selector */}
          {!collapsed && (
            <div className="px-3 py-3 border-b border-navy-rail-border shrink-0">
              <label htmlFor="org-selector" className="sr-only">
                Organization Network
              </label>
              <select
                id="org-selector"
                value={organization}
                onChange={(e) => onChangeOrganization(e.target.value as OrganizationId)}
                className="w-full bg-navy-rail-elevated border border-navy-rail-border rounded-sm px-2.5 py-1.5 text-xs font-medium text-dark-on-surface focus:outline-none focus:ring-1 focus:ring-cyan-glow"
              >
                {ORGANIZATIONS.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Navigation Groups */}
          <nav className="px-2.5 py-3 flex flex-col gap-4 overflow-y-auto flex-1">
            {NAV_GROUPS.map((group) => (
              <div key={group.group}>
                {!collapsed && (
                  <p className="px-2.5 mb-1 text-[11px] font-semibold tracking-wider uppercase text-dark-on-surface-variant">
                    {group.group}
                  </p>
                )}
                <ul className="flex flex-col gap-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeNav === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectNav(item.id);
                            onCloseMobile();
                          }}
                          aria-current={isActive ? 'page' : undefined}
                          title={item.label}
                          className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-sm text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow ${
                            isActive
                              ? 'bg-navy-rail-elevated border border-cyan-glow/30 text-dark-on-surface'
                              : 'border border-transparent text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-navy-rail-elevated'
                          } ${collapsed ? 'justify-center px-0' : ''}`}
                        >
                          <Icon
                            className={`w-[17px] h-[17px] shrink-0 ${isActive ? 'text-cyan-glow' : ''}`}
                            aria-hidden="true"
                          />
                          {!collapsed && (
                            <span className="truncate whitespace-nowrap">{item.label}</span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* User Profile Footer */}
        <div
          className={`p-3 border-t border-navy-rail-border flex items-center gap-3 shrink-0 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="w-8 h-8 rounded-full bg-cyan-glow/20 border border-cyan-glow/40 flex items-center justify-center shrink-0 text-xs font-semibold text-cyan-glow">
            ER
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-dark-on-surface truncate">
                Dr. Elena Rostova
              </p>
              <p className="text-[11px] text-dark-on-surface-variant truncate">
                Global Administrator
              </p>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
