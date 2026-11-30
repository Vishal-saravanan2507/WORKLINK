import { createSeedStore, simpleHash } from '../data/seed';
import type { WorkLinkStore } from '../data/seed';
import type {
  AiAssistResult,
  BookingEvent,
  BookingMode,
  CustomerProfile,
  LanguageCode,
  MatchedWorker,
  Message,
  PreferredTime,
  RequestStatus,
  Review,
  SafetyReport,
  ServiceCategory,
  ServiceRequest,
  User,
  UserRole,
  WorkerProfile,
} from '../types';
import {
  DEFAULT_CITY_CENTER,
  estimateEtaMinutes,
  haversineDistanceKm,
  interpolatePosition,
} from '../utils/geo';

const STORAGE_KEY = 'worklink_db_v1';
const SESSION_KEY = 'worklink_session_v1';
const CHANNEL_NAME = 'worklink_realtime_channel';

type Listener = () => void;

class WorkLinkApiService {
  private listeners = new Set<Listener>();
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = () => {
        this.notifyLocalOnly();
      };
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY || e.key === SESSION_KEY) {
          this.notifyLocalOnly();
        }
      });
    }
  }

  // TODO(prod): Replace localStorage + BroadcastChannel with WebSockets or Firebase Firestore onSnapshot listeners.
  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyLocalOnly() {
    this.listeners.forEach((fn) => fn());
  }

  private emit() {
    this.notifyLocalOnly();
    try {
      this.channel?.postMessage({ type: 'sync', ts: Date.now() });
    } catch {
      // Ignore BroadcastChannel errors in restricted contexts
    }
  }

  private loadStore(): WorkLinkStore {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as WorkLinkStore;
      }
    } catch {
      // Corrupt store fallback
    }
    const seeded = createSeedStore();
    this.saveStore(seeded, false);
    return seeded;
  }

  private saveStore(store: WorkLinkStore, broadcast = true) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    if (broadcast) {
      this.emit();
    }
  }

  resetDemoData() {
    const seeded = createSeedStore();
    this.saveStore(seeded);
  }

  // ---- Session & Auth ----

  getSessionUser(): User | null {
    const userId = localStorage.getItem(SESSION_KEY);
    if (!userId) return null;
    const store = this.loadStore();
    const user = store.users.find((u) => u.id === userId) ?? null;
    if (user?.isBlocked) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return user;
  }

  setSessionUser(userId: string | null) {
    if (userId) {
      localStorage.setItem(SESSION_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
    this.emit();
  }

  async loginWithOtp(phone: string, otp: string, role: UserRole): Promise<User> {
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      throw new Error('Please enter a valid 10-digit mobile number.');
    }
    if (!/^\d{4}$/.test(otp.trim())) {
      throw new Error('Enter any 4-digit OTP code (for example 1234).');
    }

    const store = this.loadStore();
    const existing = store.users.find((u) => u.phone === cleanPhone && u.role === role);
    if (!existing) {
      throw new Error(
        `No ${role} account found for ${cleanPhone}. Please create a new account or try a Demo Account below.`
      );
    }
    if (existing.isBlocked) {
      throw new Error('This account has been suspended by an administrator.');
    }
    this.setSessionUser(existing.id);
    return existing;
  }

  async loginWithPassword(phoneOrName: string, password: string, role: UserRole): Promise<User> {
    const query = phoneOrName.trim().toLowerCase();
    if (!query || !password) {
      throw new Error('Enter your phone/name and password.');
    }
    const store = this.loadStore();
    const passHash = simpleHash(password);
    const match = store.users.find(
      (u) =>
        u.role === role &&
        (u.phone === query.replace(/\D/g, '') || u.name.toLowerCase() === query) &&
        u.passwordHash === passHash
    );
    if (!match) {
      throw new Error('Invalid credentials. Check your phone/name and password (demo password is 1234).');
    }
    if (match.isBlocked) {
      throw new Error('This account has been suspended by an administrator.');
    }
    this.setSessionUser(match.id);
    return match;
  }

  async switchToDemoUser(userId: string): Promise<User> {
    const store = this.loadStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) throw new Error('Demo user not found.');
    if (user.isBlocked) throw new Error('This demo user is currently blocked in Admin.');
    this.setSessionUser(user.id);
    return user;
  }

  async registerCustomer(input: {
    name: string;
    phone: string;
    password: string;
    address: string;
    area: string;
    lat: number;
    lng: number;
  }): Promise<User> {
    const cleanPhone = input.phone.replace(/\D/g, '');
    if (input.name.trim().length < 2) throw new Error('Please enter your full name.');
    if (cleanPhone.length < 10) throw new Error('Please enter a valid 10-digit phone number.');
    if (input.address.trim().length < 5) throw new Error('Please enter your house/flat address.');

    const store = this.loadStore();
    if (store.users.some((u) => u.phone === cleanPhone && u.role === 'customer')) {
      throw new Error('A customer account with this phone already exists. Please log in instead.');
    }

    const user: User = {
      id: `cust-${Date.now()}`,
      role: 'customer',
      name: input.name.trim(),
      phone: cleanPhone,
      passwordHash: simpleHash(input.password || '1234'),
      photo: '',
    };

    const profile: CustomerProfile = {
      userId: user.id,
      address: input.address.trim(),
      area: input.area || DEFAULT_CITY_CENTER.name,
      lat: input.lat,
      lng: input.lng,
    };

    store.users.push(user);
    store.customerProfiles.push(profile);
    this.saveStore(store);
    this.setSessionUser(user.id);
    return user;
  }

  async registerWorker(input: {
    name: string;
    phone: string;
    password: string;
    photo?: string;
    skills: ServiceCategory[];
    experienceYears: number;
    pricePerVisit: number;
    radiusKm: number;
    bio: string;
    languages: string[];
    area: string;
    lat: number;
    lng: number;
    idDocumentName?: string;
  }): Promise<User> {
    const cleanPhone = input.phone.replace(/\D/g, '');
    if (input.name.trim().length < 2) throw new Error('Please enter your full name.');
    if (cleanPhone.length < 10) throw new Error('Please enter a valid 10-digit phone number.');
    if (input.skills.length === 0) throw new Error('Select at least one service skill.');

    const store = this.loadStore();
    if (store.users.some((u) => u.phone === cleanPhone && u.role === 'worker')) {
      throw new Error('A worker account with this phone already exists. Please log in instead.');
    }

    const user: User = {
      id: `wrk-${Date.now()}`,
      role: 'worker',
      name: input.name.trim(),
      phone: cleanPhone,
      passwordHash: simpleHash(input.password || '1234'),
      photo: input.photo || '',
    };

    const profile: WorkerProfile = {
      userId: user.id,
      skills: input.skills,
      experienceYears: Math.max(0, Number(input.experienceYears) || 1),
      pricePerVisit: Math.max(50, Number(input.pricePerVisit) || 250),
      radiusKm: Math.max(1, Number(input.radiusKm) || 5),
      bio: input.bio.trim() || 'Experienced neighborhood specialist ready for quick visits.',
      languages: input.languages.length > 0 ? input.languages : ['Tamil', 'English'],
      area: input.area || DEFAULT_CITY_CENTER.name,
      lat: input.lat,
      lng: input.lng,
      isOnline: true,
      isVerified: false, // Awaits admin approval unless verified
      idDocumentName: input.idDocumentName,
      ratingAvg: 5.0,
      ratingCount: 0,
    };

    store.users.push(user);
    store.workerProfiles.push(profile);
    this.saveStore(store);
    this.setSessionUser(user.id);
    return user;
  }

  logout() {
    this.setSessionUser(null);
  }

  // ---- Profiles ----

  getCustomerProfile(userId: string): CustomerProfile | null {
    const store = this.loadStore();
    return store.customerProfiles.find((p) => p.userId === userId) ?? null;
  }

  updateCustomerProfile(userId: string, patch: Partial<CustomerProfile>) {
    const store = this.loadStore();
    const idx = store.customerProfiles.findIndex((p) => p.userId === userId);
    if (idx !== -1) {
      store.customerProfiles[idx] = { ...store.customerProfiles[idx], ...patch };
      this.saveStore(store);
    }
  }

  getWorkerProfile(userId: string): WorkerProfile | null {
    const store = this.loadStore();
    return store.workerProfiles.find((p) => p.userId === userId) ?? null;
  }

  updateWorkerProfile(userId: string, patch: Partial<WorkerProfile>) {
    const store = this.loadStore();
    const idx = store.workerProfiles.findIndex((p) => p.userId === userId);
    if (idx !== -1) {
      store.workerProfiles[idx] = { ...store.workerProfiles[idx], ...patch };
      this.saveStore(store);
    }
  }

  getUserById(userId: string): User | null {
    const store = this.loadStore();
    return store.users.find((u) => u.id === userId) ?? null;
  }

  // ---- Matching Logic (Haversine + Online + Skill + Radius) ----

  findMatchingWorkers(
    category: ServiceCategory,
    customerLat: number,
    customerLng: number,
    overrideMinRadiusKm?: number
  ): MatchedWorker[] {
    const store = this.loadStore();
    const results: MatchedWorker[] = [];

    for (const profile of store.workerProfiles) {
      const user = store.users.find((u) => u.id === profile.userId);
      if (!user || user.isBlocked) continue;
      if (!profile.isOnline) continue;
      if (!profile.skills.includes(category)) continue;

      const distanceKm = haversineDistanceKm(customerLat, customerLng, profile.lat, profile.lng);
      const allowedRadius = overrideMinRadiusKm
        ? Math.max(profile.radiusKm, overrideMinRadiusKm)
        : profile.radiusKm;

      if (distanceKm <= allowedRadius) {
        const isBusy = store.requests.some(
          (r) =>
            r.assignedWorkerId === profile.userId &&
            (r.status === 'Accepted' ||
              r.status === 'On the way' ||
              r.status === 'Work started')
        );
        results.push({
          user,
          profile,
          distanceKm,
          etaMinutes: estimateEtaMinutes(distanceKm),
          isBusy,
        });
      }
    }

    // Rank by distance first, then rating descending (available before busy if tied)
    results.sort((a, b) => {
      if (Math.abs(a.distanceKm - b.distanceKm) > 0.05) {
        return a.distanceKm - b.distanceKm;
      }
      return b.profile.ratingAvg - a.profile.ratingAvg;
    });

    return results;
  }

  // ---- Customer Booking Lifecycle ----

  createServiceRequest(input: {
    customerId: string;
    category: ServiceCategory;
    description: string;
    photoUrl?: string;
    lat: number;
    lng: number;
    address: string;
    area: string;
    scheduledTime: string;
    preferredTimeOption: PreferredTime;
    mode: BookingMode;
    targetWorkerId?: string;
    searchRadiusKm?: number;
  }): ServiceRequest {
    const store = this.loadStore();
    const id = `req-${Date.now()}`;
    const now = new Date().toISOString();

    const targetWorker = input.targetWorkerId
      ? store.users.find((u) => u.id === input.targetWorkerId)
      : undefined;

    const initialEvent: BookingEvent = {
      id: `evt-${Date.now()}`,
      requestId: id,
      status: 'Requested',
      note:
        input.mode === 'direct' && targetWorker
          ? `Direct request sent to ${targetWorker.name}`
          : `Broadcasted to nearby ${input.category} workers`,
      timestamp: now,
    };

    const req: ServiceRequest = {
      id,
      customerId: input.customerId,
      category: input.category,
      description: input.description.trim(),
      photoUrl: input.photoUrl,
      lat: input.lat,
      lng: input.lng,
      address: input.address.trim(),
      area: input.area,
      scheduledTime: input.scheduledTime,
      preferredTimeOption: input.preferredTimeOption,
      mode: input.mode,
      targetWorkerId: input.targetWorkerId,
      searchRadiusKm: input.searchRadiusKm ?? 5,
      status: 'Requested',
      declinedByWorkerIds: [],
      createdAt: now,
      events: [initialEvent],
    };

    store.requests.unshift(req);
    this.saveStore(store);
    return req;
  }

  widenRequestRadius(requestId: string, newRadiusKm: number) {
    const store = this.loadStore();
    const req = store.requests.find((r) => r.id === requestId);
    if (!req || req.status !== 'Requested') return;
    req.searchRadiusKm = newRadiusKm;
    req.mode = 'broadcast';
    req.targetWorkerId = undefined;
    req.createdAt = new Date().toISOString(); // Reset 2-minute timer
    req.events.push({
      id: `evt-${Date.now()}`,
      requestId: req.id,
      status: 'Requested',
      note: `Search radius widened to ${newRadiusKm} km`,
      timestamp: new Date().toISOString(),
    });
    this.saveStore(store);
  }

  scheduleRequestForLater(requestId: string, scheduledLabel: string) {
    const store = this.loadStore();
    const req = store.requests.find((r) => r.id === requestId);
    if (!req || req.status !== 'Requested') return;
    req.preferredTimeOption = 'Schedule';
    req.scheduledTime = scheduledLabel;
    req.createdAt = new Date().toISOString();
    req.events.push({
      id: `evt-${Date.now()}`,
      requestId: req.id,
      status: 'Requested',
      note: `Rescheduled for ${scheduledLabel}`,
      timestamp: new Date().toISOString(),
    });
    this.saveStore(store);
  }

  simulateRequestTimeout(requestId: string) {
    const store = this.loadStore();
    const req = store.requests.find((r) => r.id === requestId);
    if (!req || req.status !== 'Requested') return;
    req.createdAt = new Date(Date.now() - 125 * 1000).toISOString();
    this.saveStore(store);
  }

  cancelRequest(requestId: string, reason = 'Cancelled by customer') {
    const store = this.loadStore();
    const req = store.requests.find((r) => r.id === requestId);
    if (!req || req.status === 'Completed' || req.status === 'Cancelled') return;
    req.status = 'Cancelled';
    req.events.push({
      id: `evt-${Date.now()}`,
      requestId: req.id,
      status: 'Cancelled',
      note: reason,
      timestamp: new Date().toISOString(),
    });
    this.saveStore(store);
  }

  getRequestsForCustomer(customerId: string): ServiceRequest[] {
    const store = this.loadStore();
    return store.requests.filter((r) => r.customerId === customerId);
  }

  confirmCompletionAndReview(
    requestId: string,
    customerId: string,
    rating: number,
    comment: string
  ) {
    const store = this.loadStore();
    const req = store.requests.find((r) => r.id === requestId);
    if (!req || !req.assignedWorkerId) return;

    req.priceConfirmed = true;

    const existingReview = store.reviews.find((rv) => rv.requestId === requestId);
    if (!existingReview) {
      const review: Review = {
        id: `rev-${Date.now()}`,
        requestId,
        workerId: req.assignedWorkerId,
        customerId,
        rating,
        comment: comment.trim() || 'Good service.',
        createdAt: new Date().toISOString(),
      };
      store.reviews.unshift(review);

      const workerProfile = store.workerProfiles.find(
        (w) => w.userId === req.assignedWorkerId
      );
      if (workerProfile) {
        const totalScore = workerProfile.ratingAvg * workerProfile.ratingCount + rating;
        workerProfile.ratingCount += 1;
        workerProfile.ratingAvg = Number((totalScore / workerProfile.ratingCount).toFixed(1));
      }
    }

    this.saveStore(store);
  }

  // ---- Worker Operations ----

  toggleWorkerOnline(workerId: string, isOnline: boolean) {
    const store = this.loadStore();
    const profile = store.workerProfiles.find((w) => w.userId === workerId);
    if (profile) {
      profile.isOnline = isOnline;
      this.saveStore(store);
    }
  }

  getIncomingRequestsForWorker(workerId: string): ServiceRequest[] {
    const store = this.loadStore();
    const profile = store.workerProfiles.find((w) => w.userId === workerId);
    if (!profile || !profile.isOnline) return [];

    return store.requests.filter((req) => {
      if (req.status !== 'Requested') return false;
      if (req.declinedByWorkerIds.includes(workerId)) return false;
      if (!profile.skills.includes(req.category)) return false;

      if (req.mode === 'direct') {
        return req.targetWorkerId === workerId;
      }

      const distanceKm = haversineDistanceKm(req.lat, req.lng, profile.lat, profile.lng);
      return distanceKm <= Math.max(profile.radiusKm, req.searchRadiusKm);
    });
  }

  getActiveJobForWorker(workerId: string): ServiceRequest | null {
    const store = this.loadStore();
    return (
      store.requests.find(
        (r) =>
          r.assignedWorkerId === workerId &&
          (r.status === 'Accepted' || r.status === 'On the way' || r.status === 'Work started')
      ) ?? null
    );
  }

  getCompletedJobsForWorker(workerId: string): ServiceRequest[] {
    const store = this.loadStore();
    return store.requests.filter(
      (r) => r.assignedWorkerId === workerId && r.status === 'Completed'
    );
  }

  acceptRequest(requestId: string, workerId: string): ServiceRequest {
    const store = this.loadStore();
    const req = store.requests.find((r) => r.id === requestId);
    const worker = store.users.find((u) => u.id === workerId);
    const workerProfile = store.workerProfiles.find((w) => w.userId === workerId);

    if (!req || req.status !== 'Requested' || req.assignedWorkerId) {
      throw new Error('This request was already taken or cancelled.');
    }

    req.status = 'Accepted';
    req.assignedWorkerId = workerId;
    if (workerProfile) {
      req.workerLiveLat = workerProfile.lat;
      req.workerLiveLng = workerProfile.lng;
    }
    req.events.push({
      id: `evt-${Date.now()}`,
      requestId: req.id,
      status: 'Accepted',
      note: `${worker?.name ?? 'Worker'} accepted the request`,
      timestamp: new Date().toISOString(),
    });

    this.saveStore(store);
    return req;
  }

  declineRequest(requestId: string, workerId: string) {
    const store = this.loadStore();
    const req = store.requests.find((r) => r.id === requestId);
    if (!req) return;
    if (!req.declinedByWorkerIds.includes(workerId)) {
      req.declinedByWorkerIds.push(workerId);
    }
    if (req.mode === 'direct' && req.targetWorkerId === workerId && req.status === 'Requested') {
      // Automatically convert to broadcast if direct worker declined
      req.mode = 'broadcast';
      req.targetWorkerId = undefined;
      req.events.push({
        id: `evt-${Date.now()}`,
        requestId: req.id,
        status: 'Requested',
        note: 'Worker declined direct request; broadened to nearby workers',
        timestamp: new Date().toISOString(),
      });
    }
    this.saveStore(store);
  }

  updateRequestStatus(
    requestId: string,
    workerId: string,
    nextStatus: RequestStatus,
    finalAmount?: number
  ) {
    const store = this.loadStore();
    const req = store.requests.find((r) => r.id === requestId);
    const workerProfile = store.workerProfiles.find((w) => w.userId === workerId);
    if (!req || req.assignedWorkerId !== workerId) return;

    req.status = nextStatus;
    if (nextStatus === 'On the way' && workerProfile) {
      req.workerLiveLat = workerProfile.lat;
      req.workerLiveLng = workerProfile.lng;
    }
    if (nextStatus === 'Work started') {
      req.workerLiveLat = req.lat;
      req.workerLiveLng = req.lng;
    }
    if (nextStatus === 'Completed') {
      req.finalAmount = finalAmount ?? workerProfile?.pricePerVisit ?? 250;
      req.workerLiveLat = req.lat;
      req.workerLiveLng = req.lng;
    }

    req.events.push({
      id: `evt-${Date.now()}`,
      requestId: req.id,
      status: nextStatus,
      note:
        nextStatus === 'Completed'
          ? `Job completed — Bill amount ₹${req.finalAmount}`
          : `Status updated to ${nextStatus}`,
      timestamp: new Date().toISOString(),
    });

    this.saveStore(store);
  }

  stepSimulatedWorkerMovement(requestId: string, progress: number) {
    const store = this.loadStore();
    const req = store.requests.find((r) => r.id === requestId);
    if (!req || req.status !== 'On the way' || !req.assignedWorkerId) return;
    const workerProfile = store.workerProfiles.find((w) => w.userId === req.assignedWorkerId);
    if (!workerProfile) return;

    const pos = interpolatePosition(
      workerProfile.lat,
      workerProfile.lng,
      req.lat,
      req.lng,
      progress
    );
    req.workerLiveLat = pos.lat;
    req.workerLiveLng = pos.lng;
    this.saveStore(store);
  }

  simulateNearbyRequestForWorker(workerId: string): ServiceRequest {
    const store = this.loadStore();
    const profile = store.workerProfiles.find((w) => w.userId === workerId);
    if (!profile) throw new Error('Worker profile not found.');

    if (!profile.isOnline) {
      profile.isOnline = true;
      this.saveStore(store, false);
    }

    const sampleCustomer = store.users.find((u) => u.role === 'customer') ?? store.users[0];
    const primarySkill = profile.skills[0] ?? 'Plumber';

    const sampleDescriptions: Record<ServiceCategory, string> = {
      Plumber: 'Kitchen sink tap leaking continuously under the counter, need urgent washer fix.',
      Electrician: 'Main hall MCB tripping whenever geyser is turned on.',
      Carpenter: 'Main wooden door lock jammed and hinge screws came loose.',
      'House Maid': 'Need 2-hour kitchen and living room deep cleaning before guests arrive.',
      Painter: 'Bedroom wall patch near window has peeling paint after rain.',
      'AC Repair': 'Split AC indoor unit blowing warm air and dripping water.',
      Cook: 'Need home cook for dinner prep (chapati, dal, and sabzi for 4 people).',
      Other: 'Need help mounting a 43-inch TV wall bracket in living room.',
    };

    // Place customer ~0.9 km away from worker
    const simLat = Number((profile.lat + 0.0062).toFixed(6));
    const simLng = Number((profile.lng - 0.0054).toFixed(6));

    return this.createServiceRequest({
      customerId: sampleCustomer.id,
      category: primarySkill,
      description: sampleDescriptions[primarySkill],
      lat: simLat,
      lng: simLng,
      address: '12A, Bharathi Colony Cross Street',
      area: profile.area || 'RS Puram',
      scheduledTime: 'Now (Urgent)',
      preferredTimeOption: 'Now',
      mode: 'broadcast',
      searchRadiusKm: Math.max(5, profile.radiusKm),
    });
  }

  // ---- Chat, Reviews & Safety ----

  getMessages(requestId: string): Message[] {
    const store = this.loadStore();
    return store.messages.filter((m) => m.requestId === requestId);
  }

  sendMessage(requestId: string, senderId: string, text: string): Message {
    const clean = text.trim();
    if (!clean) throw new Error('Message cannot be empty.');
    const store = this.loadStore();
    const msg: Message = {
      id: `msg-${Date.now()}`,
      requestId,
      senderId,
      text: clean,
      time: new Date().toISOString(),
    };
    store.messages.push(msg);
    this.saveStore(store);
    return msg;
  }

  getReviewForRequest(requestId: string): Review | null {
    const store = this.loadStore();
    return store.reviews.find((r) => r.requestId === requestId) ?? null;
  }

  getReviewsForWorker(workerId: string): Review[] {
    const store = this.loadStore();
    return store.reviews.filter((r) => r.workerId === workerId);
  }

  submitReport(reporterId: string, targetUserId: string, requestId: string, reason: string) {
    const store = this.loadStore();
    const report: SafetyReport = {
      id: `rep-${Date.now()}`,
      reporterId,
      targetUserId,
      requestId,
      reason: reason.trim() || 'Safety or conduct concern',
      createdAt: new Date().toISOString(),
    };
    store.reports.unshift(report);
    this.saveStore(store);
    return report;
  }

  // ---- Admin Operations ----

  getAdminSnapshot(): WorkLinkStore {
    return this.loadStore();
  }

  approveWorker(workerId: string, approved: boolean) {
    const store = this.loadStore();
    const profile = store.workerProfiles.find((w) => w.userId === workerId);
    if (profile) {
      profile.isVerified = approved;
      this.saveStore(store);
    }
  }

  toggleBlockUser(userId: string, isBlocked: boolean) {
    const store = this.loadStore();
    const user = store.users.find((u) => u.id === userId);
    if (user && user.role !== 'admin') {
      user.isBlocked = isBlocked;
      this.saveStore(store);
    }
  }

  // ---- Gemini Server-Side AI Helper ----

  async analyzeProblemWithAI(text: string, language: LanguageCode): Promise<AiAssistResult> {
    const res = await fetch('/api/ai-assist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not analyze description right now.');
    }
    return data as AiAssistResult;
  }
}

export const api = new WorkLinkApiService();
