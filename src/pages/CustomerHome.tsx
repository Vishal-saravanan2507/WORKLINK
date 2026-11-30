import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  List,
  LocateFixed,
  Map as MapIcon,
  MessageSquare,
  Phone,
  Radio,
  Star,
  Upload,
  XCircle,
} from 'lucide-react';
import { AiAssistBox } from '../components/AiAssistBox';
import { Avatar } from '../components/Avatar';
import { ChatDrawer } from '../components/ChatDrawer';
import { MapView } from '../components/MapView';
import { SERVICE_CATEGORIES, ServiceCategoryIcon } from '../components/ServiceIcon';
import { WorkerCard } from '../components/WorkerCard';
import { api } from '../services/api';
import type {
  AiAssistResult,
  LanguageCode,
  PreferredTime,
  RequestStatus,
  ServiceCategory,
  ServiceRequest,
  User,
} from '../types';
import { DEFAULT_CITY_CENTER, getBrowserLocation, NEIGHBORHOOD_LOCALITIES } from '../utils/geo';
import { CATEGORY_LABELS, STATUS_LABELS, t } from '../utils/i18n';

interface CustomerHomeProps {
  user: User;
  language: LanguageCode;
  viewTab: 'home' | 'requests';
  onSwitchToRequests: () => void;
}

const PROGRESS_STEPS: RequestStatus[] = [
  'Requested',
  'Accepted',
  'On the way',
  'Work started',
  'Completed',
];

export function CustomerHome({
  user,
  language,
  viewTab,
  onSwitchToRequests,
}: CustomerHomeProps) {
  const profile = api.getCustomerProfile(user.id);
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | null>(null);
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [preferredTime, setPreferredTime] = useState<PreferredTime>('Now');
  const [scheduledNote, setScheduledNote] = useState('Today, 5:00 PM');
  const [address, setAddress] = useState(profile?.address ?? '12, DB Road');
  const [area, setArea] = useState(profile?.area ?? DEFAULT_CITY_CENTER.name);
  const [lat, setLat] = useState(profile?.lat ?? DEFAULT_CITY_CENTER.lat);
  const [lng, setLng] = useState(profile?.lng ?? DEFAULT_CITY_CENTER.lng);
  const [searchRadius, setSearchRadius] = useState(5);
  const [displayMode, setDisplayMode] = useState<'both' | 'list' | 'map'>('both');
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);

  // Chat & Rating state
  const [chatRequestId, setChatRequestId] = useState<string | null>(null);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  const customerRequests = api.getRequestsForCustomer(user.id);
  const activeRequest = customerRequests.find(
    (r) => r.status !== 'Cancelled' && !(r.status === 'Completed' && r.priceConfirmed)
  );

  // Simulated worker movement toward customer when status === 'On the way'
  useEffect(() => {
    if (!activeRequest || activeRequest.status !== 'On the way') return;
    let step = 0;
    const timer = window.setInterval(() => {
      step = Math.min(1, step + 0.14);
      api.stepSimulatedWorkerMovement(activeRequest.id, step);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [activeRequest?.id, activeRequest?.status]);

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleApplyAi = (suggestion: AiAssistResult) => {
    setSelectedCategory(suggestion.category);
    setDescription(suggestion.refinedDescription);
    setPreferredTime(suggestion.urgency);
    setFormError(null);
  };

  const handleAreaChange = (newArea: string) => {
    setArea(newArea);
    const found = NEIGHBORHOOD_LOCALITIES.find((l) => l.name === newArea);
    if (found) {
      setLat(found.lat);
      setLng(found.lng);
    }
  };

  const handleRefreshGps = async () => {
    try {
      const coords = await getBrowserLocation();
      setLat(coords.lat);
      setLng(coords.lng);
    } catch {
      // Silent fallback to selected neighborhood coordinates
    }
  };

  const matchedWorkers = selectedCategory
    ? api.findMatchingWorkers(selectedCategory, lat, lng, searchRadius)
    : [];
  const availableWorkers = matchedWorkers.filter((w) => !w.isBusy);

  const handleBook = (mode: 'direct' | 'broadcast', targetWorkerId?: string) => {
    if (!selectedCategory) return;
    if (description.trim().length < 4) {
      setFormError('Please briefly describe the problem (for example: "kitchen tap leaking").');
      return;
    }
    if (address.trim().length < 4) {
      setFormError('Please confirm your house or flat address.');
      return;
    }
    setFormError(null);

    api.createServiceRequest({
      customerId: user.id,
      category: selectedCategory,
      description,
      photoUrl,
      lat,
      lng,
      address,
      area,
      preferredTimeOption: preferredTime,
      scheduledTime:
        preferredTime === 'Now'
          ? 'Right now'
          : preferredTime === 'Today'
            ? 'Later today'
            : scheduledNote,
      mode,
      targetWorkerId,
      searchRadiusKm: searchRadius,
    });

    setSelectedCategory(null);
    setDescription('');
    setPhotoUrl(undefined);
    onSwitchToRequests();
  };

  // ---- Render Live Tracking View if on Requests tab OR active request exists and user clicked Requests ----
  const renderLiveTracking = (req: ServiceRequest) => {
    const workerUser = req.assignedWorkerId ? api.getUserById(req.assignedWorkerId) : null;
    const workerProfile = req.assignedWorkerId
      ? api.getWorkerProfile(req.assignedWorkerId)
      : null;
    const existingReview = api.getReviewForRequest(req.id);

    const elapsedSeconds = Math.max(
      0,
      Math.floor((Date.now() - new Date(req.createdAt).getTime()) / 1000)
    );
    const timedOut = req.status === 'Requested' && elapsedSeconds >= 120;
    const currentStepIdx = PROGRESS_STEPS.indexOf(req.status);

    const liveWorkerPos =
      workerUser && (req.status === 'Accepted' || req.status === 'On the way' || req.status === 'Work started')
        ? {
            lat: req.workerLiveLat ?? workerProfile?.lat ?? req.lat,
            lng: req.workerLiveLng ?? workerProfile?.lng ?? req.lng,
            name: workerUser.name,
          }
        : null;

    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-slate-200 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <ServiceCategoryIcon category={req.category} size="md" />
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {CATEGORY_LABELS[req.category][language]} ·{' '}
                  <span className="text-orange-600">{STATUS_LABELS[req.status][language]}</span>
                </h2>
                <p className="text-xs text-slate-500">
                  {req.mode === 'broadcast' ? 'Broadcast booking' : 'Direct booking'} ·{' '}
                  {req.scheduledTime} · {req.area}
                </p>
              </div>
            </div>

            {req.status === 'Requested' && (
              <div className="text-right space-y-1">
                <p className="text-xs font-bold text-slate-700 font-mono-num">
                  Waiting {Math.floor(elapsedSeconds / 60)}:
                  {String(elapsedSeconds % 60).padStart(2, '0')} / 2:00
                </p>
                <div className="flex items-center justify-end gap-3">
                  {!timedOut && (
                    <button
                      type="button"
                      onClick={() => api.simulateRequestTimeout(req.id)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline"
                    >
                      Test 2m timeout
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => api.cancelRequest(req.id)}
                    className="text-xs font-semibold text-rose-700 hover:underline"
                  >
                    Cancel Request
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 6-State Stepper */}
          <div className="grid grid-cols-5 gap-1.5">
            {PROGRESS_STEPS.map((step, idx) => {
              const reached = currentStepIdx >= idx;
              return (
                <div key={step} className="space-y-1.5">
                  <div
                    className={`h-2 rounded-full transition-colors ${
                      reached ? 'bg-orange-600' : 'bg-slate-200'
                    }`}
                  />
                  <p
                    className={`text-[11px] font-semibold leading-tight ${
                      reached ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {STATUS_LABELS[step][language]}
                  </p>
                </div>
              );
            })}
          </div>

          <p className="text-sm text-slate-700 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
            {req.description}
          </p>

          {/* 2-Minute Timeout Fallback */}
          {timedOut && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    {t(language, 'noWorkersYet')}
                  </h3>
                  <p className="text-xs text-amber-900 mt-0.5">
                    Nearby workers have not accepted within 2 minutes. You can widen your search area or schedule for later.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => api.widenRequestRadius(req.id, 12)}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  {t(language, 'widenRadius')}
                </button>
                <button
                  type="button"
                  onClick={() => api.scheduleRequestForLater(req.id, 'Tomorrow, 9:00 AM')}
                  className="min-h-[44px] px-4 rounded-xl bg-white border border-amber-300 text-amber-950 text-xs font-bold"
                >
                  {t(language, 'scheduleLater')}
                </button>
              </div>
            </div>
          )}

          {/* Assigned Worker Details + Live Map */}
          {workerUser && workerProfile && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar name={workerUser.name} src={workerUser.photo} sizeClass="w-12 h-12" />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-base font-bold text-slate-900">{workerUser.name}</h3>
                      {workerProfile.isVerified && (
                        <BadgeCheck className="w-4 h-4 text-emerald-700" aria-label="Verified" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 font-mono-num">
                      ★ {workerProfile.ratingAvg} · Base ₹{workerProfile.pricePerVisit}/visit ·{' '}
                      {workerUser.phone}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChatRequestId(req.id)}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-4 h-4" aria-hidden="true" />
                    <span>{t(language, 'chatWithWorker')} & Safety</span>
                  </button>
                  <a
                    href={`tel:${workerUser.phone}`}
                    className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" />
                    <span>{t(language, 'callWorker')}</span>
                  </a>
                </div>
              </div>

              {req.status !== 'Completed' && (
                <MapView
                  centerLat={req.lat}
                  centerLng={req.lng}
                  customerLabel="Your Home"
                  liveWorkerPos={liveWorkerPos}
                  heightClass="h-64 sm:h-72"
                />
              )}
            </div>
          )}

          {/* Waiting Map when still Requested */}
          {req.status === 'Requested' && (
            <MapView
              centerLat={req.lat}
              centerLng={req.lng}
              customerLabel="Your Home"
              radiusKm={req.searchRadiusKm}
              workers={api.findMatchingWorkers(req.category, req.lat, req.lng, req.searchRadiusKm)}
              heightClass="h-56"
            />
          )}

          {/* Completion & Rating Flow */}
          {req.status === 'Completed' && !req.priceConfirmed && (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-emerald-950">
                    Work Completed — Confirm Final Price
                  </h3>
                  <p className="text-xs text-emerald-900">
                    Worker entered the final amount below. Confirm and rate their work.
                  </p>
                </div>
                <span className="text-2xl font-extrabold text-emerald-900 font-mono-num">
                  ₹{req.finalAmount ?? workerProfile?.pricePerVisit ?? 250}
                </span>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-emerald-950">
                  Rate {workerUser?.name}
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingStars(star)}
                      aria-label={`Rate ${star} stars`}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-emerald-200 flex items-center justify-center"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= ratingStars
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={2}
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                placeholder="Share a quick review (e.g., polite, arrived on time, fixed cleanly)..."
                className="w-full p-3 rounded-xl border border-emerald-200 bg-white text-sm text-slate-900"
              />

              <button
                type="button"
                onClick={() => {
                  api.confirmCompletionAndReview(req.id, user.id, ratingStars, ratingComment);
                  setRatingComment('');
                }}
                className="w-full min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm"
              >
                Confirm ₹{req.finalAmount ?? 250} & Submit Rating
              </button>
            </div>
          )}

          {existingReview && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-sm text-slate-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                You rated this job {existingReview.rating}/5: “{existingReview.comment}”
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (viewTab === 'requests') {
    const recentClosed = customerRequests.filter(
      (r) => r.status === 'Completed' || r.status === 'Cancelled'
    );
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Active Service Request
          </h1>
        </div>

        {activeRequest ? (
          renderLiveTracking(activeRequest)
        ) : (
          <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
            <p className="text-base font-bold text-slate-900">No active request right now</p>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Pick a service from Home (like Plumber or Electrician) to see nearby workers and track them live.
            </p>
            {recentClosed.length > 0 && (
              <p className="text-xs text-slate-500">
                You have {recentClosed.length} past booking(s) in History.
              </p>
            )}
          </div>
        )}

        {chatRequestId && activeRequest && (
          <ChatDrawer
            request={activeRequest}
            currentUser={user}
            otherUser={
              activeRequest.assignedWorkerId
                ? api.getUserById(activeRequest.assignedWorkerId)
                : null
            }
            onClose={() => setChatRequestId(null)}
          />
        )}
      </div>
    );
  }

  // ---- Customer Home View ----
  return (
    <div className="space-y-6">
      {/* Banner if an active booking is already running */}
      {activeRequest && (
        <div className="p-4 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-orange-300 font-semibold">Live Booking in Progress</p>
            <p className="text-sm font-bold">
              {activeRequest.category} · {activeRequest.status}
            </p>
          </div>
          <button
            type="button"
            onClick={onSwitchToRequests}
            className="min-h-[40px] px-4 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold"
          >
            Track Live Status
          </button>
        </div>
      )}

      {!selectedCategory ? (
        <>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {t(language, 'whatNeedHelp')}
            </h1>
            <p className="text-sm text-slate-600">{t(language, 'chooseService')}</p>
          </div>

          <AiAssistBox language={language} onApplySuggestion={handleApplyAi} />

          {/* 8-Service Category Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {SERVICE_CATEGORIES.map((cat) => {
              const onlineCount = api.findMatchingWorkers(cat, lat, lng, 10).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 hover:border-orange-500 text-left transition-colors flex flex-col gap-3 min-h-[120px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
                >
                  <ServiceCategoryIcon category={cat} size="md" />
                  <div>
                    <p className="text-base font-bold text-slate-900">
                      {CATEGORY_LABELS[cat][language]}
                    </p>
                    <p className="text-xs text-slate-500 font-mono-num mt-0.5">
                      {onlineCount} nearby online
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        /* Step 2: Raise Request + Nearby Workers List & Map */
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className="min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-800 inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>All Services</span>
            </button>

            <div className="flex items-center gap-2">
              <ServiceCategoryIcon category={selectedCategory} size="sm" />
              <h1 className="text-xl font-extrabold text-slate-900">
                {CATEGORY_LABELS[selectedCategory][language]}
              </h1>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Problem Details & Broadcast CTA */}
            <div className="lg:col-span-5 p-5 rounded-3xl bg-white border border-slate-200 space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                {t(language, 'raiseRequest')}
              </h2>

              {formError && (
                <p role="alert" className="p-3 rounded-xl bg-rose-50 text-xs font-semibold text-rose-800">
                  {formError}
                </p>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t(language, 'describeIssue')}
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={`Describe your ${selectedCategory.toLowerCase()} issue (e.g., leaking kitchen tap)...`}
                  className="w-full p-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
                />
              </div>

              {/* Optional photo upload */}
              <div className="flex items-center gap-3">
                <label className="min-h-[44px] px-3.5 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-orange-500 text-xs font-semibold text-slate-700 inline-flex items-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  <span>{photoUrl ? 'Photo Attached' : 'Add Photo (Optional)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoUrl(undefined)}
                    className="text-xs font-semibold text-rose-700 inline-flex items-center gap-1"
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    Remove
                  </button>
                )}
              </div>

              {/* Preferred Time */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  When do you need help?
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Now', 'Today', 'Schedule'] as PreferredTime[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPreferredTime(opt)}
                      className={`min-h-[42px] rounded-xl text-xs font-bold border transition-colors ${
                        preferredTime === opt
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {preferredTime === 'Schedule' && (
                  <div className="mt-2 flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                    <input
                      type="text"
                      value={scheduledNote}
                      onChange={(e) => setScheduledNote(e.target.value)}
                      placeholder="e.g. Tomorrow 10:00 AM"
                      className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Address & Area Confirmation */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">Service Address</span>
                  <button
                    type="button"
                    onClick={handleRefreshGps}
                    className="text-xs font-semibold text-orange-700 inline-flex items-center gap-1"
                  >
                    <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                    GPS
                  </button>
                </div>
                <select
                  value={area}
                  onChange={(e) => handleAreaChange(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                >
                  {NEIGHBORHOOD_LOCALITIES.map((loc) => (
                    <option key={loc.name} value={loc.name}>
                      {loc.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Flat / Street"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs"
                />
              </div>

              {/* Rapido-Style Broadcast CTA */}
              <button
                type="button"
                onClick={() => handleBook('broadcast')}
                className="w-full min-h-[50px] px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Radio className="w-4 h-4" aria-hidden="true" />
                <span>
                  {t(language, 'broadcastBtn')} ({availableWorkers.length})
                </span>
              </button>
              <p className="text-[11px] text-slate-500 text-center">
                First nearby worker to accept gets the job immediately—or pick one directly from the list.
              </p>
            </div>

            {/* Right Column: Nearby Workers (List + Leaflet Map) */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {t(language, 'nearbyWorkers')} ({matchedWorkers.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Within {searchRadius} km of {area} · Sorted by distance & rating
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Search radius"
                    value={searchRadius}
                    onChange={(e) => setSearchRadius(Number(e.target.value))}
                    className="min-h-[40px] px-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                  >
                    <option value={5}>5 km</option>
                    <option value={8}>8 km</option>
                    <option value={12}>12 km</option>
                  </select>

                  <div className="flex items-center p-1 bg-slate-200/70 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setDisplayMode('both')}
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold ${
                        displayMode === 'both' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Both
                    </button>
                    <button
                      type="button"
                      onClick={() => setDisplayMode('list')}
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                        displayMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t(language, 'listView')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDisplayMode('map')}
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                        displayMode === 'map' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t(language, 'mapView')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {(displayMode === 'map' || displayMode === 'both') && (
                <MapView
                  centerLat={lat}
                  centerLng={lng}
                  customerLabel={area}
                  radiusKm={searchRadius}
                  workers={matchedWorkers}
                  selectedWorkerId={selectedWorkerId}
                  onSelectWorker={(wid) => setSelectedWorkerId(wid)}
                  heightClass={displayMode === 'both' ? 'h-64 sm:h-72' : 'h-80 sm:h-96'}
                />
              )}

              {matchedWorkers.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
                  <p className="text-sm font-bold text-slate-900">
                    No online {selectedCategory} workers within {searchRadius} km
                  </p>
                  <p className="text-xs text-slate-600">
                    Try widening the search radius or broadcast your request so any worker coming online receives it.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchRadius(12)}
                    className="min-h-[42px] px-4 rounded-xl bg-slate-900 text-white text-xs font-bold"
                  >
                    {t(language, 'widenRadius')}
                  </button>
                </div>
              ) : (
                (displayMode === 'list' || displayMode === 'both') && (
                  <div className="space-y-3">
                    {matchedWorkers.map((mw) => (
                      <WorkerCard
                        key={mw.user.id}
                        matched={mw}
                        isSelected={selectedWorkerId === mw.user.id}
                        onSelect={() => setSelectedWorkerId(mw.user.id)}
                        onBookDirect={(workerId) => handleBook('direct', workerId)}
                        language={language}
                      />
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
