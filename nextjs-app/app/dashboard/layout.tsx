'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTheme } from 'next-themes';

type TabValue = 'conversations' | 'analytics';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const { theme, setTheme } = useTheme();

  // Build breadcrumb segments
  const getBreadcrumbSegments = () => {
    const segments = pathname.split('/').filter(Boolean);

    // Main dashboard page
    if (segments.length === 1 && segments[0] === 'dashboard') {
      return [{ label: 'Claude Logs', path: '/dashboard' }];
    }

    // Analytics page
    if (pathname === '/dashboard/analytics') {
      return [{ label: 'Claude Logs', path: '/dashboard' }];
    }

    // Conversation detail page
    const convMatch = pathname.match(/^\/dashboard\/conversations\/(.+)$/);
    if (convMatch) {
      return [
        { label: 'Claude Logs', path: '/dashboard' },
        { label: 'Conversation', path: '' }
      ];
    }

    // Default fallback
    return [{ label: 'Claude Logs', path: '/dashboard' }];
  };

  const breadcrumbSegments = getBreadcrumbSegments();

  // Determine active tab based on pathname
  const getActiveTab = (): TabValue => {
    if (pathname.startsWith('/dashboard/analytics')) return 'analytics';
    return 'conversations';
  };

  const activeTab = getActiveTab();

  const navItems = [
    { value: 'conversations' as TabValue, label: 'Conversations', path: '/dashboard' },
    { value: 'analytics' as TabValue, label: 'Analytics', path: '/dashboard/analytics' },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-white/[0.03]">
        {/* Top Row: Logo/Breadcrumb and Profile */}
        <div className="flex items-center justify-between h-12 px-6">
          {/* Logo and Breadcrumb */}
          <div className="flex items-center gap-2">
            <a href="/dashboard" className="hover:opacity-70 transition-opacity">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
              </svg>
            </a>
            {breadcrumbSegments.map((segment, index) => (
              <div key={index} className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">/</span>
                {segment.path ? (
                  <button
                    onClick={() => router.push(segment.path)}
                    className="text-xs cursor-pointer hover:opacity-70 transition-opacity text-foreground"
                  >
                    {segment.label}
                  </button>
                ) : (
                  <span className="text-xs text-foreground">
                    {segment.label}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Settings */}
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm cursor-pointer transition-opacity hover:opacity-80 bg-muted text-foreground"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
            </button>

            {/* Dropdown Menu */}
            {showProfileMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowProfileMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg z-20 bg-card border border-border">
                  <div className="py-1">
                    <button
                      onClick={() => {
                        setTheme(theme === 'dark' ? 'light' : 'dark');
                        setShowProfileMenu(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-sm transition-colors flex items-center justify-between hover:bg-white/5 text-foreground"
                    >
                      <span>Theme</span>
                      <span className="text-xs">{theme === 'dark' ? 'Dark' : 'Light'}</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-border bg-white/[0.03]">
        <div className="px-3">
          <nav className="flex items-end gap-1 h-10">
            {navItems.map((item) => (
              <Link
                key={item.value}
                href={item.path}
                className={`px-3 h-full text-xs transition-colors relative inline-flex items-center ${
                  activeTab === item.value
                    ? 'text-foreground border-b-[3px] border-foreground'
                    : 'text-muted-foreground border-b-[3px] border-transparent hover:text-foreground'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      {children}
    </div>
  );
}
