import { Briefcase, ClipboardList, History, Home, ShieldCheck, User as UserIcon } from 'lucide-react';
import type { LanguageCode, UserRole } from '../types';
import { t } from '../utils/i18n';
import type { AppTab } from './TopBar';

interface BottomNavProps {
  role: UserRole;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  language: LanguageCode;
  badgeCount?: number;
}

export function BottomNav({
  role,
  activeTab,
  onSelectTab,
  language,
  badgeCount = 0,
}: BottomNavProps) {
  const items: { id: AppTab; label: string; icon: typeof Home; badge?: number }[] =
    role === 'admin'
      ? [
          { id: 'admin', label: t(language, 'navAdmin'), icon: ShieldCheck },
          { id: 'profile', label: t(language, 'navProfile'), icon: UserIcon },
        ]
      : [
          { id: 'home', label: t(language, 'navHome'), icon: Home },
          {
            id: 'requests',
            label: role === 'worker' ? t(language, 'navJobs') : t(language, 'navRequests'),
            icon: role === 'worker' ? Briefcase : ClipboardList,
            badge: badgeCount,
          },
          { id: 'history', label: t(language, 'navHistory'), icon: History },
          { id: 'profile', label: t(language, 'navProfile'), icon: UserIcon },
        ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 h-16 px-2"
    >
      <div
        className={`h-full grid ${
          items.length === 2 ? 'grid-cols-2' : 'grid-cols-4'
        } items-center`}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
                active ? 'text-orange-600' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center font-mono-num">
                    {item.badge}
                  </span>
                ) : null}
              </div>
              <span className="text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
