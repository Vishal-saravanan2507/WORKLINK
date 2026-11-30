# WorkLink — Hyperlocal On-Demand Neighborhood Worker Platform

WorkLink connects households with nearby verified small-time skilled workers (plumbers, electricians, carpenters, house maids, painters, AC technicians, and cooks) within minutes—operating with a Rapido/Uber-style dispatch and live tracking model.

## Features Implemented

### Roles & Authentication
- **Role Selection**: Choose between **Customer**, **Worker**, or **Admin** on the welcome screen.
- **Phone + Mock OTP & Password Fallback**: Sign in using any 4-digit mock OTP (e.g. `1234`) or name/phone + password (`1234` for seeded accounts).
- **Session Persistence & Logout**: Persists active session across refreshes; Logout is accessible on every screen.
- **1-Tap Demo Switcher**: Switch instantly between Customer, Worker, and Admin demo accounts from the welcome screen or Profile page.

### Customer Experience
- **Location & Registration**: Captures name, phone, full address, and locality using browser GPS (`navigator.geolocation`) with manual neighborhood dropdown fallback.
- **8-Service Category Grid**: Plumber, Carpenter, Electrician, House Maid, Painter, AC Repair, Cook, Other.
- **Gemini AI Problem Helper**: Type a plain phrase like *"my kitchen tap is leaking"* and the server-side Gemini endpoint (`/api/ai-assist`) suggests the right category, urgency (`Now`/`Today`/`Schedule`), and a clear technician-ready description.
- **Matching & Dual Booking Modes**:
  - Uses the **Haversine formula** to calculate distance, filter by `isOnline === true`, matching skill, and worker service radius (default 5 km), ranked by distance then rating.
  - Toggle between **List** and interactive **Leaflet + OpenStreetMap** views.
  - **Broadcast (Rapido-style)**: Sends to all nearby online workers; first to accept claims the job.
  - **Direct Book**: Pick a specific worker from the list or map.
- **Live Job Tracking & Timeout Fallback**:
  - 6-state lifecycle: `Requested` → `Accepted` → `On the way` → `Work started` → `Completed` / `Cancelled`.
  - Simulated worker position moving smoothly toward the customer on the Leaflet map during `On the way`.
  - 2-minute timeout fallback showing *"No workers available right now"* with **Widen Search to 12 km** and **Schedule for Later** actions.
- **Post-Completion & Safety**: Confirm final bill amount, rate 1–5 stars with review, in-app **Chat**, **Call**, **Share Booking Details**, and **Safety Report**.

### Worker Experience
- **Go Online / Go Offline Toggle**: Control availability for incoming dispatches.
- **Incoming Requests with 30s Countdown**: View problem summary, distance, customer area, and preferred time; Accept or Decline.
- **Simulate Nearby Request**: One-tap button to generate a realistic nearby customer request for single-device testing.
- **Active Job & Navigation**: Unlocks customer street address & phone only after acceptance, shows route map, and advances status (`On the way` → `Start work` → `Complete work` with final amount).
- **Earnings Dashboard**: Displays Today, This Week, Total Jobs, and Average Rating.

### Extras
- **English / Tamil (`தமிழ்`) Language Toggle**.
- **Admin Console**: Approve/revoke worker ID verification, view all bookings, inspect safety reports, and block/unblock users.
- **15 Preloaded Workers & 3 Sample Customers** centered around Coimbatore neighborhoods (`RS Puram`, `Race Course`, `Saibaba Colony`, `Gandhipuram`, `Tatabad`, `Peelamedu`, `Singanallur`, `Kuniyamuthur`).

---

## How to Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional for AI Problem Helper: configure `GEMINI_API_KEY` in environment secrets.
3. Start development server (Express + Vite on port 3000):
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```

---

## Project Structure

- `server.ts` — Express server + `/api/ai-assist` Gemini proxy + Vite middleware
- `src/types/index.ts` — TypeScript domain models
- `src/data/seed.ts` — 15 workers, 3 customers, 1 admin, initial history & reviews
- `src/utils/geo.ts` — Haversine distance, ETA, interpolation, GPS helper
- `src/utils/i18n.ts` — English & Tamil translations
- `src/services/api.ts` — Storage + BroadcastChannel event service layer (swappable for backend/Firebase)
- `src/hooks/useWorkLink.ts` — Real-time subscription and 1-second timer tick hook
- `src/components/` — `MapView`, `WorkerCard`, `ChatDrawer`, `AiAssistBox`, `TopBar`, `BottomNav`, `Avatar`, `ServiceIcon`
- `src/pages/` — `AuthScreen`, `CustomerHome`, `WorkerDashboard`, `HistoryPage`, `ProfilePage`, `AdminPage`

---

## Data Model

- **User**: `id, role, name, phone, passwordHash, photo, isBlocked`
- **CustomerProfile**: `userId, address, area, lat, lng`
- **WorkerProfile**: `userId, skills[], experienceYears, pricePerVisit, radiusKm, bio, languages[], area, lat, lng, isOnline, isVerified, ratingAvg, ratingCount`
- **ServiceRequest**: `id, customerId, category, description, photoUrl, lat, lng, address, area, scheduledTime, mode, status, assignedWorkerId, finalAmount, events[], createdAt`
- **BookingEvent**: `id, requestId, status, note, timestamp`
- **Message**: `id, requestId, senderId, text, time`
- **Review**: `id, requestId, workerId, customerId, rating, comment, createdAt`

---

## Production Roadmap

1. **Real Backend & Geospatial Queries**: Migrate `src/services/api.ts` to PostgreSQL + PostGIS (or Firestore + GeoHashes) behind authenticated REST/GraphQL endpoints for sub-100ms radius indexing at scale.
2. **Real-Time Dispatch Engine**: Replace `BroadcastChannel` + `localStorage` with WebSockets (Socket.IO / Redis PubSub) or Firebase listeners with atomic first-accept locking (`UPDATE requests SET assigned_worker_id = $1 WHERE id = $2 AND assigned_worker_id IS NULL`) to prevent race conditions.
3. **SMS OTP Authentication**: Integrate MSG91 / Twilio Verify / Firebase Phone Auth with rate-limiting and JWT refresh tokens.
4. **UPI & Escrow Payments**: Add Razorpay / Cashfree UPI Intent & QR collection after job completion, with automated worker payout settlements and digital GST invoices.
5. **Push Notifications & Background Location**: Integrate Firebase Cloud Messaging (FCM) for wake-on-request ringtones on worker phones and periodic foreground/background GPS pings while `On the way`.
6. **KYC & Worker Background Verification**: Integrate Aadhaar/PAN DigiLocker verification APIs, live selfie liveness checks, and local police verification workflows prior to activating the `Verified` badge.
