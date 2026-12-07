import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Send, Download } from 'lucide-react';
import { DropNextLogo } from '@/components/brand/DropNextLogo';
import { Button } from '@/components/ui/Button';

const NAV_LINKS = [
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Connection Modes', href: '/#connection-modes' },
  { label: 'Privacy', href: '/#privacy' },
  { label: 'FAQ', href: '/#faq' },
];

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isLanding = location.pathname === '/';

  return (
    <header className="sticky top-0 z-40 border-b border-dn-border/80 bg-white/95 backdrop-blur-sm">
      <div className="dn-container flex min-h-[4.5rem] items-center justify-between py-3">
        <Link to="/" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dn-blue/40 rounded-xl">
          <DropNextLogo mode="full" variant="light" size="md" />
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-dn-muted transition-colors hover:text-dn-navy"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Desktop CTAs */}
        <div className="hidden items-center gap-3 md:flex">
          <Link to="/receive">
            <Button
              variant={location.pathname === '/receive' ? 'secondary' : 'outline'}
              size="sm"
              leftIcon={<Download className="h-4 w-4" />}
            >
              Join a Transfer
            </Button>
          </Link>
          <Link to="/send">
            <Button
              variant={location.pathname === '/send' ? 'secondary' : 'primary'}
              size="sm"
              leftIcon={<Send className="h-4 w-4" />}
            >
              Create a Transfer
            </Button>
          </Link>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-dn-border bg-white text-dn-navy hover:bg-dn-bg md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile / compact drawer */}
      {mobileOpen && (
        <div className="border-t border-dn-border bg-white px-4 pb-5 pt-4 md:hidden">
          <div className="flex flex-col gap-2">
            {isLanding &&
              NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-dn-ink hover:bg-dn-bg"
                >
                  {item.label}
                </a>
              ))}
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Link to="/send" onClick={() => setMobileOpen(false)}>
                <Button variant="primary" className="w-full" leftIcon={<Send className="h-4 w-4" />}>
                  Create a Transfer
                </Button>
              </Link>
              <Link to="/receive" onClick={() => setMobileOpen(false)}>
                <Button variant="outline" className="w-full" leftIcon={<Download className="h-4 w-4" />}>
                  Join a Transfer
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
