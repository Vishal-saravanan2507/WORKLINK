import { LogOut } from 'lucide-react';
import type { LanguageCode, User } from '../types';
import { t } from '../utils/i18n';

export type AppTab = 'home' | 'requests' | 'history' | 'profile' | 'admin';

interface TopBarProps {
  user: User;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onLogout: () => void;
  language: LanguageCode;
}

export function TopBar({ user, activeTab, onSelectTab, onLogout, language }: TopBarProps) {
  const navItems: { id: AppTab; label: string }[] =
    user.role === 'admin'
      ? [
          { id: 'admin', label: t(language, 'navAdmin') },
          { id: 'profile', label: t(language, 'navProfile') },
        ]
      : [
          { id: 'home', label: t(language, 'navHome') },
          {
            id: 'requests',
            label: user.role === 'worker' ? t(language, 'navJobs') : t(language, 'navRequests'),
          },
          { id: 'history', label: t(language, 'navHistory') },
          { id: 'profile', label: t(language, 'navProfile') },
        ];

  return (
    <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab(user.role === 'admin' ? 'admin' : 'home')}
          className="text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 rounded-md px-1"
        >
          Work<span className="text-orange-600">Link</span>
        </button>

        {/* Zone 2: Concise single-line desktop nav links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`text-sm font-semibold whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
                  isActive
                    ? 'border-orange-600 text-slate-900'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (Log out) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
          >
            <LogOut className="w-4 h-4 text-slate-600" aria-hidden="true" />
            <span>{t(language, 'logout')}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
