import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Send,
  Download,
  Activity,
  History,
  Radar,
  Settings,
  Info,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { DropNextLogo } from '@/components/brand/DropNextLogo';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

const CORE_ITEMS: NavItem[] = [
  { label: 'Home', to: '/', icon: <Home className="h-4 w-4" /> },
  { label: 'Create Transfer', to: '/send', icon: <Send className="h-4 w-4" /> },
  { label: 'Join Transfer', to: '/receive', icon: <Download className="h-4 w-4" /> },
  { label: 'Transfer Progress', to: '/transfer', icon: <Activity className="h-4 w-4" /> },
];

const WORKSPACE_ITEMS: NavItem[] = [
  { label: 'Transfer History', to: '/history', icon: <History className="h-4 w-4" /> },
  { label: 'Nearby Devices', to: '/nearby', icon: <Radar className="h-4 w-4" /> },
  { label: 'Settings', to: '/settings', icon: <Settings className="h-4 w-4" /> },
  { label: 'About', to: '/about', icon: <Info className="h-4 w-4" /> },
];

export const AppLayout: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => {
  const location = useLocation();
  const [tabletMenuOpen, setTabletMenuOpen] = useState(false);

  const renderNavLink = (item: NavItem, onNavigate?: () => void) => {
    const active = location.pathname === item.to;
    return (
      <li key={item.to}>
        <Link
          to={item.to}
          onClick={onNavigate}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
            active
              ? 'bg-dn-blue text-white shadow-blue-glow'
              : 'text-dn-ink hover:bg-dn-bg'
          }`}
        >
          {item.icon}
          <span>{item.label}</span>
        </Link>
      </li>
    );
  };

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <div className="flex flex-1 flex-col justify-between gap-6">
      <div className="space-y-6">
        <div>
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-dn-muted">
            Core Workflow
          </p>
          <ul className="mt-2 space-y-1">
            {CORE_ITEMS.map((item) => renderNavLink(item, onNavigate))}
          </ul>
        </div>

        <div>
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-dn-muted">
            Tools &amp; Preferences
          </p>
          <ul className="mt-2 space-y-1">
            {WORKSPACE_ITEMS.map((item) => renderNavLink(item, onNavigate))}
          </ul>
        </div>
      </div>

      <div className="rounded-2xl border border-dn-border bg-dn-bg p-4 text-xs text-dn-muted">
        <div className="flex items-center gap-2 font-semibold text-dn-navy">
          <ShieldCheck className="h-3.5 w-3.5 text-dn-success" />
          Encrypted WebRTC P2P
        </div>
        <p className="mt-1.5 leading-relaxed">
          Files stream directly between devices in memory-safe chunks with SHA-256 verification.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-dn-bg text-dn-ink lg:flex">
      <aside className="hidden w-72 shrink-0 flex-col border-r border-dn-border bg-white p-5 lg:flex">
        <div className="mb-8 px-1">
          <Link to="/">
            <DropNextLogo mode="full" variant="light" size="md" />
          </Link>
        </div>
        {renderSidebarLinks()}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-dn-border bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:hidden">
          <Link to="/">
            <DropNextLogo mode="full" variant="light" size="sm" />
          </Link>
          <button
            type="button"
            aria-label={tabletMenuOpen ? 'Close sidebar' : 'Open sidebar'}
            onClick={() => setTabletMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-dn-border bg-white text-dn-navy"
          >
            {tabletMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {tabletMenuOpen && (
          <div className="border-b border-dn-border bg-white p-5 lg:hidden">
            {renderSidebarLinks(() => setTabletMenuOpen(false))}
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          <div className="mb-7 flex flex-col justify-between gap-3 border-b border-dn-border/80 pb-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-dn-navy sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-dn-muted sm:text-base">{subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to={location.pathname === '/send' ? '/receive' : '/send'}
                className="text-sm font-semibold text-dn-blue hover:text-dn-blue-hover"
              >
                {location.pathname === '/send'
                  ? 'Switch to Join Transfer →'
                  : 'Switch to Create Transfer →'}
              </Link>
            </div>
          </div>

          {children}
        </main>
      </div>

      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-dn-border bg-white/95 px-2 py-2 backdrop-blur-sm md:hidden"
      >
        {CORE_ITEMS.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold ${
                active ? 'text-dn-blue' : 'text-dn-muted'
              }`}
            >
              {item.icon}
              <span>
                {item.label
                  .replace('Create ', '')
                  .replace('Join ', 'Join')
                  .replace('Transfer Progress', 'Progress')
                  .replace(' Transfer', '')}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
