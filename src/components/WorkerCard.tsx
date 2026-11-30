import { BadgeCheck, Star } from 'lucide-react';
import type { LanguageCode, MatchedWorker } from '../types';
import { t } from '../utils/i18n';
import { Avatar } from './Avatar';

interface WorkerCardProps {
  matched: MatchedWorker;
  isSelected?: boolean;
  onSelect?: () => void;
  onBookDirect: (workerId: string) => void;
  language: LanguageCode;
}

export function WorkerCard({
  matched,
  isSelected,
  onSelect,
  onBookDirect,
  language,
}: WorkerCardProps) {
  const { user, profile, distanceKm, etaMinutes, isBusy } = matched;

  return (
    <div
      onClick={onSelect}
      className={`p-4 rounded-2xl bg-white border transition-colors cursor-pointer ${
        isSelected
          ? 'border-orange-600 ring-1 ring-orange-600'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <Avatar name={user.name} src={user.photo} sizeClass="w-14 h-14 text-base" />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 truncate">{user.name}</h3>
            <span className="text-sm font-bold text-slate-900 font-mono-num whitespace-nowrap shrink-0">
              ₹{profile.pricePerVisit}–₹{profile.pricePerVisit + 150}
              <span className="text-xs font-normal text-slate-500">
                {t(language, 'perVisit')}
              </span>
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
            <span className="font-medium text-slate-800">{profile.skills.join(', ')}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{profile.experienceYears} yrs exp</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num font-semibold text-slate-900">
              {distanceKm} km (~{etaMinutes} min)
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-900 font-mono-num">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
              {profile.ratingAvg} ({profile.ratingCount})
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            {profile.isVerified ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {t(language, 'verified')}
              </span>
            ) : (
              <span className="text-slate-500">Verification pending</span>
            )}
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            {isBusy ? (
              <span className="font-semibold text-amber-700">Busy on job</span>
            ) : (
              <span className="font-semibold text-emerald-700">
                {profile.isOnline ? t(language, 'online') : t(language, 'offline')}
              </span>
            )}
          </div>

          <p className="mt-2 text-xs text-slate-600 line-clamp-2">{profile.bio}</p>
        </div>
      </div>

      <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500 truncate">
          {profile.area} · Speaks {profile.languages.join(', ')}
        </span>
        <button
          type="button"
          disabled={isBusy}
          onClick={(e) => {
            e.stopPropagation();
            onBookDirect(user.id);
          }}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-45 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
        >
          {isBusy ? 'Busy' : t(language, 'directBook')}
        </button>
      </div>
    </div>
  );
}
