import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  Briefcase,
  CheckCircle2,
  LocateFixed,
  ShieldCheck,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { SERVICE_CATEGORIES } from '../components/ServiceIcon';
import { api } from '../services/api';
import type { LanguageCode, ServiceCategory, User, UserRole } from '../types';
import { DEFAULT_CITY_CENTER, getBrowserLocation, NEIGHBORHOOD_LOCALITIES } from '../utils/geo';

interface AuthScreenProps {
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onAuthenticated: (user: User) => void;
}

type AuthMode = 'otp' | 'password' | 'register';

export function AuthScreen({ language, onChangeLanguage, onAuthenticated }: AuthScreenProps) {
  const [role, setRole] = useState<UserRole>('customer');
  const [authMode, setAuthMode] = useState<AuthMode>('otp');
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Login fields
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [password, setPassword] = useState('');

  // Shared registration fields
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regArea, setRegArea] = useState(DEFAULT_CITY_CENTER.name);
  const [regLat, setRegLat] = useState(DEFAULT_CITY_CENTER.lat);
  const [regLng, setRegLng] = useState(DEFAULT_CITY_CENTER.lng);
  const [locLoading, setLocLoading] = useState(false);

  // Customer registration
  const [regAddress, setRegAddress] = useState('');

  // Worker registration
  const [workerSkills, setWorkerSkills] = useState<ServiceCategory[]>(['Plumber']);
  const [workerExp, setWorkerExp] = useState('4');
  const [workerPrice, setWorkerPrice] = useState('250');
  const [workerRadius, setWorkerRadius] = useState('5');
  const [workerLanguages, setWorkerLanguages] = useState('Tamil, English');
  const [workerBio, setWorkerBio] = useState('');
  const [workerIdName, setWorkerIdName] = useState<string | undefined>(undefined);
  const [workerPhoto, setWorkerPhoto] = useState<string | undefined>(undefined);

  const handleSelectArea = (areaName: string) => {
    setRegArea(areaName);
    const found = NEIGHBORHOOD_LOCALITIES.find((l) => l.name === areaName);
    if (found) {
      setRegLat(found.lat);
      setRegLng(found.lng);
    }
  };

  const handleUseGps = async () => {
    setLocLoading(true);
    setError(null);
    try {
      const coords = await getBrowserLocation();
      setRegLat(coords.lat);
      setRegLng(coords.lng);
      setInfoMsg(`GPS captured (${coords.lat}, ${coords.lng}).`);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? `${err.message} Choose your neighborhood area from the dropdown below.`
          : 'Unable to get GPS. Choose your area manually.'
      );
    } finally {
      setLocLoading(false);
    }
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setWorkerPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleIdUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setWorkerIdName(file.name);
    }
  };

  const toggleSkill = (skill: ServiceCategory) => {
    setWorkerSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (!otpSent) {
        if (phone.replace(/\D/g, '').length < 10) {
          setError('Enter a 10-digit mobile number first.');
          return;
        }
        setOtpSent(true);
        setInfoMsg('Mock OTP sent! Enter any 4 digits (e.g. 1234) to sign in.');
        return;
      }
      const user = await api.loginWithOtp(phone, otp, role);
      onAuthenticated(user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const user = await api.loginWithPassword(phone, password, role);
      onAuthenticated(user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (role === 'customer') {
        const user = await api.registerCustomer({
          name: regName,
          phone: regPhone,
          password: regPassword,
          address: regAddress,
          area: regArea,
          lat: regLat,
          lng: regLng,
        });
        onAuthenticated(user);
      } else if (role === 'worker') {
        const user = await api.registerWorker({
          name: regName,
          phone: regPhone,
          password: regPassword,
          photo: workerPhoto,
          skills: workerSkills,
          experienceYears: Number(workerExp),
          pricePerVisit: Number(workerPrice),
          radiusKm: Number(workerRadius),
          languages: workerLanguages
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          bio: workerBio,
          area: regArea,
          lat: regLat,
          lng: regLng,
          idDocumentName: workerIdName,
        });
        onAuthenticated(user);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  const handleQuickDemo = async (userId: string) => {
    setError(null);
    try {
      const user = await api.switchToDemoUser(userId);
      onAuthenticated(user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to switch to demo user.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Minimal Top Bar */}
      <header className="bg-white border-b border-slate-200 h-14 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-4">
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            Work<span className="text-orange-600">Link</span>
          </span>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                language === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('ta')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                language === 'ta' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              தமிழ்
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 lg:py-10 grid lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Editorial Hero & Instant Demo Access */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          <div className="relative rounded-3xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[260px] lg:min-h-[360px] flex-1">
            <img
              src="/src/assets/images/worklink_welcome_hero_1796032322601.jpg"
              alt="Neighborhood technician arriving with tools in residential community"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent p-6 sm:p-8 flex flex-col justify-end">
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight max-w-md [text-wrap:balance]">
                Trusted neighborhood help at your door in minutes.
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-slate-200 max-w-md">
                Book verified plumbers, electricians, carpenters, and daily helpers around your block—or go online as a worker to take nearby jobs.
              </p>
            </div>
          </div>

          {/* 1-Click Demo Accounts for Instant Testing */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Instant Demo Accounts (1-Tap)</h2>
              <span className="text-xs text-slate-500">Test full end-to-end flow</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickDemo('cust-1')}
                className="min-h-[48px] p-3 rounded-xl border border-slate-200 hover:border-orange-500 hover:bg-orange-50/50 text-left transition-colors"
              >
                <p className="text-sm font-bold text-slate-900">Ananya Sharma</p>
                <p className="text-xs text-slate-600">Customer · RS Puram · 9840111222</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('wrk-1')}
                className="min-h-[48px] p-3 rounded-xl border border-slate-200 hover:border-orange-500 hover:bg-orange-50/50 text-left transition-colors"
              >
                <p className="text-sm font-bold text-slate-900">Rajesh Kumar</p>
                <p className="text-xs text-slate-600">Plumber · Online · 9876500001</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('wrk-4')}
                className="min-h-[48px] p-3 rounded-xl border border-slate-200 hover:border-orange-500 hover:bg-orange-50/50 text-left transition-colors"
              >
                <p className="text-sm font-bold text-slate-900">Karthik Subramanian</p>
                <p className="text-xs text-slate-600">Electrician · Online · 9876500004</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('admin-1')}
                className="min-h-[48px] p-3 rounded-xl border border-slate-200 hover:border-orange-500 hover:bg-orange-50/50 text-left transition-colors"
              >
                <p className="text-sm font-bold text-slate-900">Senthil Nathan</p>
                <p className="text-xs text-slate-600">Admin Console · Approvals & Safety</p>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Role Selector + Auth Card */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 flex flex-col justify-center">
          <div className="space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Choose your role</h2>
              <p className="text-sm text-slate-600 mt-1">
                Sign in with phone OTP, password, or create a new profile.
              </p>
            </div>

            {/* Role Picker */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setRole('customer');
                  setError(null);
                }}
                className={`min-h-[52px] p-2.5 rounded-2xl border text-center transition-colors flex flex-col items-center justify-center gap-1 ${
                  role === 'customer'
                    ? 'border-orange-600 bg-orange-50 text-orange-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <UserIcon className="w-5 h-5" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-bold">Customer</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('worker');
                  setError(null);
                }}
                className={`min-h-[52px] p-2.5 rounded-2xl border text-center transition-colors flex flex-col items-center justify-center gap-1 ${
                  role === 'worker'
                    ? 'border-orange-600 bg-orange-50 text-orange-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Briefcase className="w-5 h-5" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-bold">Worker</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('admin');
                  if (authMode === 'register') setAuthMode('otp');
                  setError(null);
                }}
                className={`min-h-[52px] p-2.5 rounded-2xl border text-center transition-colors flex flex-col items-center justify-center gap-1 ${
                  role === 'admin'
                    ? 'border-orange-600 bg-orange-50 text-orange-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                <span className="text-xs sm:text-sm font-bold">Admin</span>
              </button>
            </div>

            {/* Auth Method Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('otp');
                  setError(null);
                }}
                className={`flex-1 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                  authMode === 'otp' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Phone + OTP
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('password');
                  setError(null);
                }}
                className={`flex-1 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                  authMode === 'password' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Password
              </button>
              {role !== 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setError(null);
                  }}
                  className={`flex-1 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                    authMode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  New Sign Up
                </button>
              )}
            </div>

            {error && (
              <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800 font-medium">
                {error}
              </div>
            )}

            {infoMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 font-medium">
                {infoMsg}
              </div>
            )}

            {/* OTP Form */}
            {authMode === 'otp' && (
              <form onSubmit={handleOtpSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={
                      role === 'customer'
                        ? 'e.g. 9840111222'
                        : role === 'worker'
                          ? 'e.g. 9876500001'
                          : '9000000000'
                    }
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-orange-600"
                    required
                  />
                </div>

                {otpSent && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      4-Digit OTP (any 4 digits work)
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="1234"
                      className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-base tracking-widest font-mono-num focus:outline-none focus:ring-2 focus:ring-orange-600"
                      required
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm transition-colors"
                >
                  {otpSent ? `Verify OTP & Enter as ${role}` : 'Send Mock OTP'}
                </button>
              </form>
            )}

            {/* Password Form */}
            {authMode === 'password' && (
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Phone Number or Full Name
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. Ananya Sharma or 9840111222"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Password (demo accounts use 1234)
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-600"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition-colors"
                >
                  Sign In
                </button>
              </form>
            )}

            {/* Registration Form */}
            {authMode === 'register' && role !== 'admin' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-4 max-h-[58vh] overflow-y-auto pr-1">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Your name"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-600"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="10-digit mobile"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-orange-600"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Set Simple Password
                  </label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create a password (default 1234)"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-600"
                  />
                </div>

                {/* Location: GPS or Manual Locality */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">Neighborhood Location</span>
                    <button
                      type="button"
                      onClick={handleUseGps}
                      disabled={locLoading}
                      className="min-h-[36px] px-3 rounded-lg bg-white border border-slate-300 hover:border-orange-500 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5"
                    >
                      <LocateFixed className="w-3.5 h-3.5 text-orange-600" aria-hidden="true" />
                      <span>{locLoading ? 'Detecting...' : 'Use Browser GPS'}</span>
                    </button>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">
                      Or choose area manually
                    </label>
                    <select
                      value={regArea}
                      onChange={(e) => handleSelectArea(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                    >
                      {NEIGHBORHOOD_LOCALITIES.map((loc) => (
                        <option key={loc.name} value={loc.name}>
                          {loc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {role === 'customer' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Home / Flat Address
                    </label>
                    <input
                      type="text"
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      placeholder="Flat/Door No, Street, Landmark"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-600"
                      required
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Select Your Skills
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {SERVICE_CATEGORIES.map((skill) => {
                          const active = workerSkills.includes(skill);
                          return (
                            <button
                              key={skill}
                              type="button"
                              onClick={() => toggleSkill(skill)}
                              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors ${
                                active
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              {skill}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Exp (yrs)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="50"
                          value={workerExp}
                          onChange={(e) => setWorkerExp(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          ₹ / Visit
                        </label>
                        <input
                          type="number"
                          min="50"
                          step="10"
                          value={workerPrice}
                          onChange={(e) => setWorkerPrice(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Radius (km)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="25"
                          value={workerRadius}
                          onChange={(e) => setWorkerRadius(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Languages Spoken
                      </label>
                      <input
                        type="text"
                        value={workerLanguages}
                        onChange={(e) => setWorkerLanguages(e.target.value)}
                        placeholder="Tamil, English, Hindi"
                        className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Short Bio</label>
                      <textarea
                        rows={2}
                        value={workerBio}
                        onChange={(e) => setWorkerBio(e.target.value)}
                        placeholder="Mention tools you carry or common repairs you handle"
                        className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <label className="min-h-[44px] px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer hover:border-orange-500">
                        <Upload className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {workerPhoto ? 'Photo ready' : 'Upload Profile Photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="sr-only"
                        />
                      </label>

                      <label className="min-h-[44px] px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer hover:border-orange-500">
                        <CheckCircle2 className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {workerIdName ? workerIdName : 'Optional ID for Verification'}
                        </span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          onChange={handleIdUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm transition-colors"
                >
                  Create {role === 'customer' ? 'Customer' : 'Worker'} Account
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
