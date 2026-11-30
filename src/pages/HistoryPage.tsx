import { Star } from 'lucide-react';
import { ServiceCategoryIcon } from '../components/ServiceIcon';
import { api } from '../services/api';
import type { LanguageCode, User } from '../types';
import { CATEGORY_LABELS, STATUS_LABELS } from '../utils/i18n';

interface HistoryPageProps {
  user: User;
  language: LanguageCode;
}

export function HistoryPage({ user, language }: HistoryPageProps) {
  const snapshot = api.getAdminSnapshot();
  const list =
    user.role === 'worker'
      ? snapshot.requests.filter((r) => r.assignedWorkerId === user.id)
      : snapshot.requests.filter((r) => r.customerId === user.id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          {user.role === 'worker' ? 'Completed & Past Jobs' : 'Your Booking History'}
        </h1>
        <p className="text-sm text-slate-600">
          {list.length} {list.length === 1 ? 'record' : 'records'} on your account
        </p>
      </div>

      {list.length === 0 ? (
        <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-2">
          <p className="text-base font-bold text-slate-900">No history yet</p>
          <p className="text-sm text-slate-600">
            {user.role === 'worker'
              ? 'Jobs you accept and complete will show up here with earnings.'
              : 'Your completed and cancelled service bookings will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((req) => {
            const partner =
              user.role === 'worker'
                ? api.getUserById(req.customerId)
                : req.assignedWorkerId
                  ? api.getUserById(req.assignedWorkerId)
                  : null;
            const review = api.getReviewForRequest(req.id);

            return (
              <div
                key={req.id}
                className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ServiceCategoryIcon category={req.category} size="sm" />
                    <div>
                      <h2 className="text-sm sm:text-base font-bold text-slate-900">
                        {CATEGORY_LABELS[req.category][language]} ·{' '}
                        <span
                          className={
                            req.status === 'Completed'
                              ? 'text-emerald-700'
                              : req.status === 'Cancelled'
                                ? 'text-rose-700'
                                : 'text-orange-600'
                          }
                        >
                          {STATUS_LABELS[req.status][language]}
                        </span>
                      </h2>
                      <p className="text-xs text-slate-500">
                        {partner ? partner.name : 'Unassigned'} · {req.area} ·{' '}
                        {new Date(req.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {req.finalAmount !== undefined && (
                    <span className="text-base font-extrabold text-slate-900 font-mono-num">
                      ₹{req.finalAmount}
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-700">{req.description}</p>

                {review && (
                  <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-900 font-mono-num">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                      {review.rating}/5
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>“{review.comment}”</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
