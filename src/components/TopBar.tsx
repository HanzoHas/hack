import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Menu,
  ChevronRight,
  Search,
  Bell,
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Package,
  RefreshCw,
} from 'lucide-react';
import {
  NavSectionId,
  NotificationAlert,
  REPORTING_PERIODS,
  ReportingPeriodId,
} from '../data/networkData';
import { NAV_GROUPS } from './Sidebar';

interface TopBarProps {
  activeNav: NavSectionId;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  reportingPeriod: ReportingPeriodId;
  onReportingPeriodChange: (period: ReportingPeriodId) => void;
  notifications: NotificationAlert[];
  onMarkAllRead: () => void;
  onSelectNotification: (alert: NotificationAlert) => void;
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeNav,
  searchQuery,
  onSearchChange,
  reportingPeriod,
  onReportingPeriodChange,
  notifications,
  onMarkAllRead,
  onSelectNotification,
  onOpenMobileMenu,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  let currentGroup = 'Overview';
  let currentLabel = 'Global Intelligence';
  for (const g of NAV_GROUPS) {
    const found = g.items.find((item) => item.id === activeNav);
    if (found) {
      currentGroup = g.group;
      currentLabel = found.label;
      break;
    }
  }

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  const renderToneIcon = (tone: NotificationAlert['tone']) => {
    switch (tone) {
      case 'error':
        return <AlertTriangle className="w-4 h-4 text-light-error mt-0.5 shrink-0" aria-hidden="true" />;
      case 'secondary':
        return <ArrowLeftRight className="w-4 h-4 text-light-secondary mt-0.5 shrink-0" aria-hidden="true" />;
      case 'tertiary':
        return <CheckCircle2 className="w-4 h-4 text-light-tertiary mt-0.5 shrink-0" aria-hidden="true" />;
      case 'warning':
        return <Package className="w-4 h-4 text-light-warning mt-0.5 shrink-0" aria-hidden="true" />;
    }
  };

  return (
    <header className="sticky top-0 z-30 h-14 bg-light-surface border-b border-light-outline-variant px-4 lg:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-sm border border-light-outline-variant text-light-on-surface hover:bg-light-surface-low shrink-0"
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs font-medium text-light-on-surface-variant truncate"
        >
          <span className="whitespace-nowrap">LEARNFLOW</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline whitespace-nowrap">{currentGroup}</span>
          <ChevronRight className="hidden sm:inline w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="text-light-on-surface font-semibold truncate">{currentLabel}</span>
        </nav>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Search */}
        <div className="relative hidden md:block w-56 lg:w-64">
          <Search
            className="w-3.5 h-3.5 text-light-outline absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search country or school..."
            aria-label="Search countries or schools"
            className="w-full pl-8 pr-3 py-1.5 rounded-sm bg-light-surface-low border border-light-outline-variant text-xs text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-2 focus:ring-cyan-glow focus:bg-light-surface"
          />
        </div>

        {/* Reporting Period Filter */}
        <div className="hidden sm:block">
          <label htmlFor="date-filter" className="sr-only">
            Reporting Period
          </label>
          <select
            id="date-filter"
            value={reportingPeriod}
            onChange={(e) => onReportingPeriodChange(e.target.value as ReportingPeriodId)}
            className="rounded-sm bg-light-surface-low border border-light-outline-variant px-2.5 py-1.5 text-xs font-medium text-light-on-surface focus:outline-none focus:ring-2 focus:ring-cyan-glow"
          >
            {REPORTING_PERIODS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {/* Clean Sync Indicator */}
        <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-light-tertiary-container/60 border border-light-tertiary/20 text-[11px] font-medium text-light-on-tertiary-container whitespace-nowrap">
          <RefreshCw className="w-3 h-3" aria-hidden="true" />
          <span>Synthetic Demo Sync</span>
        </div>

        {/* Notification Center */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label={`Open notifications (${unreadCount} unread)`}
            aria-expanded={notifOpen}
            className="relative inline-flex items-center justify-center w-8 h-8 rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-light-error text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                role="region"
                aria-label="Notification Center"
                className="absolute right-0 mt-2 w-80 sm:w-96 bg-light-surface border border-light-outline-variant rounded shadow-lg z-50 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-light-outline-variant flex items-center justify-between gap-2">
                  <h2 className="text-[13px] font-semibold text-light-on-surface">
                    Intelligence Alerts
                  </h2>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-medium text-light-secondary tabular-nums">
                      {unreadCount} Unread
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="text-[11px] font-medium text-light-on-surface-variant hover:text-light-on-surface underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                </div>
                <ul className="divide-y divide-light-outline-variant max-h-80 overflow-y-auto">
                  {notifications.map((alert) => (
                    <li key={alert.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectNotification(alert);
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-light-surface-low transition-colors flex items-start gap-2.5 ${
                          alert.read ? 'opacity-70' : 'bg-light-surface'
                        }`}
                      >
                        {renderToneIcon(alert.tone)}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-light-on-surface truncate">
                              {alert.title}
                            </p>
                            <span className="text-[11px] text-light-outline whitespace-nowrap shrink-0">
                              {alert.timestamp}
                            </span>
                          </div>
                          <p className="text-xs text-light-on-surface-variant mt-0.5">
                            {alert.detail}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};
