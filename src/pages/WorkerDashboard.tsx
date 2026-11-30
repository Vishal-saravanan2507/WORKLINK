import { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Power,
  Sparkles,
  Star,
} from 'lucide-react';
import { ChatDrawer } from '../components/ChatDrawer';
import { MapView } from '../components/MapView';
import { ServiceCategoryIcon } from '../components/ServiceIcon';
import { api } from '../services/api';
import type { LanguageCode, ServiceRequest, User } from '../types';
import { estimateEtaMinutes, haversineDistanceKm } from '../utils/geo';
import { CATEGORY_LABELS, STATUS_LABELS, t } from '../utils/i18n';

interface WorkerDashboardProps {
  user: User;
  language: LanguageCode;
  viewTab: 'home' | 'requests';
  onSwitchToJobs: () => void;
}

export function WorkerDashboard({
  user,
  language,
  viewTab,
  onSwitchToJobs,
}: WorkerDashboardProps) {
  const profile = api.getWorkerProfile(user.id);
  const [finalAmountInput, setFinalAmountInput] = useState(
    String(profile?.pricePerVisit ?? 250)
  );
  const [chatOpen, setChatOpen] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  if (!profile) {
    return (
      <div className="p-6 rounded-2xl bg-white border border-slate-200">
        <p className="text-sm text-slate-700">Worker profile not found.</p>
      </div>
    );
  }

  const incomingRequests = api.getIncomingRequestsForWorker(user.id);
  const activeJob = api.getActiveJobForWorker(user.id);
  const completedJobs = api.getCompletedJobsForWorker(user.id);
  const seenAtRef = useRef<Record<string, number>>({});

  // Start a fresh 30s countdown when an incoming request first appears for this worker
  incomingRequests.forEach((req) => {
    if (!seenAtRef.current[req.id]) {
      seenAtRef.current[req.id] = Date.now();
    }
  });

  useEffect(() => {
    incomingRequests.forEach((req) => {
      const seenAt = seenAtRef.current[req.id];
      if (seenAt && Date.now() - seenAt >= 30000) {
        api.declineRequest(req.id, user.id);
      }
    });
  });

  // Earnings stats
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;

  const todayEarnings = completedJobs
    .filter((j) => new Date(j.createdAt).getTime() >= startOfToday.getTime())
    .reduce((sum, j) => sum + (j.finalAmount ?? profile.pricePerVisit), 0);

  const weekEarnings = completedJobs
    .filter((j) => new Date(j.createdAt).getTime() >= weekAgo)
    .reduce((sum, j) => sum + (j.finalAmount ?? profile.pricePerVisit), 0);

  const handleAccept = (req: ServiceRequest) => {
    setStatusError(null);
    try {
      api.acceptRequest(req.id, user.id);
      setFinalAmountInput(String(profile.pricePerVisit));
      onSwitchToJobs();
    } catch (err: unknown) {
      setStatusError(err instanceof Error ? err.message : 'Unable to accept request.');
    }
  };

  const renderActiveJobCard = (job: ServiceRequest) => {
    const customerUser = api.getUserById(job.customerId);
    const distanceKm = haversineDistanceKm(profile.lat, profile.lng, job.lat, job.lng);

    return (
      <div className="p-5 rounded-3xl bg-white border border-slate-200 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <ServiceCategoryIcon category={job.category} size="md" />
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {CATEGORY_LABELS[job.category][language]} ·{' '}
                <span className="text-orange-600">{STATUS_LABELS[job.status][language]}</span>
              </h2>
              <p className="text-xs text-slate-600 font-mono-num">
                {distanceKm} km away · Est. {estimateEtaMinutes(distanceKm)} min
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="min-h-[44px] px-3.5 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>Chat</span>
            </button>
            {customerUser && (
              <a
                href={`tel:${customerUser.phone}`}
                className="min-h-[44px] px-3.5 rounded-xl bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>Call</span>
              </a>
            )}
          </div>
        </div>

        {/* Customer details shown ONLY after accepting */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <p className="text-xs font-bold text-slate-500">Customer Details (Unlocked)</p>
          <p className="text-base font-bold text-slate-900">
            {customerUser?.name ?? 'Customer'} ·{' '}
            <span className="font-mono-num">{customerUser?.phone}</span>
          </p>
          <p className="text-sm text-slate-700 flex items-start gap-1.5">
            <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {job.address}, {job.area}
            </span>
          </p>
          <p className="text-sm text-slate-800 pt-1 border-t border-slate-200">{job.description}</p>
        </div>

        {/* Directions Map */}
        <MapView
          centerLat={job.lat}
          centerLng={job.lng}
          customerLabel={customerUser?.name ?? 'Customer'}
          liveWorkerPos={{
            lat: job.workerLiveLat ?? profile.lat,
            lng: job.workerLiveLng ?? profile.lng,
            name: user.name,
          }}
          heightClass="h-64"
        />

        {/* Status Progression Controls */}
        <div className="pt-2">
          {job.status === 'Accepted' && (
            <button
              type="button"
              onClick={() => api.updateRequestStatus(job.id, user.id, 'On the way')}
              className="w-full min-h-[50px] rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
            >
              <Navigation className="w-4 h-4" aria-hidden="true" />
              <span>Mark On the Way</span>
            </button>
          )}

          {job.status === 'On the way' && (
            <button
              type="button"
              onClick={() => api.updateRequestStatus(job.id, user.id, 'Work started')}
              className="w-full min-h-[50px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm"
            >
              Arrived — Start Work
            </button>
          )}

          {job.status === 'Work started' && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
              <label className="block text-xs font-bold text-emerald-950">
                Enter Final Bill Amount (₹)
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="number"
                  min="50"
                  step="10"
                  value={finalAmountInput}
                  onChange={(e) => setFinalAmountInput(e.target.value)}
                  className="flex-1 min-h-[46px] px-3.5 rounded-xl border border-emerald-300 bg-white text-base font-bold font-mono-num text-slate-900"
                />
                <button
                  type="button"
                  onClick={() =>
                    api.updateRequestStatus(
                      job.id,
                      user.id,
                      'Completed',
                      Number(finalAmountInput) || profile.pricePerVisit
                    )
                  }
                  className="min-h-[46px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Complete Work</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {chatOpen && (
          <ChatDrawer
            request={job}
            currentUser={user}
            otherUser={customerUser}
            onClose={() => setChatOpen(false)}
          />
        )}
      </div>
    );
  };

  if (viewTab === 'requests') {
    return (
      <div className="space-y-5">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          {t(language, 'activeJob')}
        </h1>
        {activeJob ? (
          renderActiveJobCard(activeJob)
        ) : (
          <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
            <p className="text-base font-bold text-slate-900">No active job right now</p>
            <p className="text-sm text-slate-600">
              Go to Home to accept incoming requests or simulate a nearby request to test.
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Online/Offline Switch Card */}
      <div className="p-5 rounded-3xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-slate-900">{user.name}</h1>
            {profile.isVerified ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                {t(language, 'verified')}
              </span>
            ) : (
              <span className="text-xs font-semibold text-amber-700">
                ID Pending Admin Approval
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600">
            {profile.skills.join(', ')} · {profile.area} ({profile.radiusKm} km radius) · ₹
            {profile.pricePerVisit}/visit
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => api.simulateNearbyRequestForWorker(user.id)}
            className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-orange-600" aria-hidden="true" />
            <span>{t(language, 'simulateRequest')}</span>
          </button>

          <button
            type="button"
            onClick={() => api.toggleWorkerOnline(user.id, !profile.isOnline)}
            className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors ${
              profile.isOnline
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            <Power className="w-4 h-4" aria-hidden="true" />
            <span>{profile.isOnline ? t(language, 'goOnline') : t(language, 'goOffline')}</span>
          </button>
        </div>
      </div>

      {/* 4-Column Earnings KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">{t(language, 'earningsToday')}</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 font-mono-num flex items-center">
            <IndianRupee className="w-5 h-5 mr-0.5 text-slate-700" aria-hidden="true" />
            {todayEarnings}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">{t(language, 'earningsWeek')}</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 font-mono-num flex items-center">
            <IndianRupee className="w-5 h-5 mr-0.5 text-slate-700" aria-hidden="true" />
            {weekEarnings}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">{t(language, 'totalJobs')}</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 font-mono-num">
            {completedJobs.length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">{t(language, 'avgRating')}</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 font-mono-num inline-flex items-center gap-1.5">
            <Star className="w-5 h-5 fill-amber-400 text-amber-500" aria-hidden="true" />
            {profile.ratingAvg}
          </p>
        </div>
      </div>

      {statusError && (
        <p role="alert" className="p-3 rounded-xl bg-rose-50 text-xs font-semibold text-rose-800">
          {statusError}
        </p>
      )}

      {/* Active Job Banner if running */}
      {activeJob && renderActiveJobCard(activeJob)}

      {/* Incoming Nearby Requests */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {t(language, 'incomingRequests')} ({incomingRequests.length})
          </h2>
          {!profile.isOnline && (
            <span className="text-xs font-semibold text-amber-700">
              Go online to receive nearby requests
            </span>
          )}
        </div>

        {incomingRequests.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
            <p className="text-sm font-bold text-slate-900">
              {profile.isOnline
                ? 'Listening for nearby customer requests...'
                : 'You are currently offline'}
            </p>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Switch to a Customer account to raise a real request, or tap “Simulate Nearby Request” above to test accepting a job right now.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {incomingRequests.map((req) => {
              const dist = haversineDistanceKm(profile.lat, profile.lng, req.lat, req.lng);
              const seenAt = seenAtRef.current[req.id] ?? Date.now();
              const elapsed = Math.floor((Date.now() - seenAt) / 1000);
              const countdown = Math.max(0, 30 - elapsed);

              return (
                <div
                  key={req.id}
                  className="p-5 rounded-3xl bg-white border-2 border-orange-500 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <ServiceCategoryIcon category={req.category} size="md" />
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900">
                          {CATEGORY_LABELS[req.category][language]}
                        </h3>
                        <p className="text-xs text-slate-600 font-mono-num">
                          {dist} km away · {req.area} · {req.scheduledTime}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700 font-mono-num">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {countdown}s
                    </span>
                  </div>

                  {/* 30-second countdown visual progress */}
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-orange-600 transition-all duration-500"
                      style={{ width: `${(countdown / 30) * 100}%` }}
                    />
                  </div>

                  <p className="text-sm text-slate-800">{req.description}</p>

                  {req.photoUrl && (
                    <img
                      src={req.photoUrl}
                      alt="Problem photo attached by customer"
                      className="w-full h-36 object-cover rounded-2xl border border-slate-200"
                    />
                  )}

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => api.declineRequest(req.id, user.id)}
                      className="min-h-[46px] rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-bold"
                    >
                      {t(language, 'decline')}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(activeJob)}
                      onClick={() => handleAccept(req)}
                      className="min-h-[46px] rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-bold"
                    >
                      {activeJob ? 'Finish Active Job First' : t(language, 'accept')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
