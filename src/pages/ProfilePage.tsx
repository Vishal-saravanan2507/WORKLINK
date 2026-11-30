import { useState } from 'react';
import { Globe, LogOut, RefreshCw, Save, Users } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { api } from '../services/api';
import type { LanguageCode, User } from '../types';
import { NEIGHBORHOOD_LOCALITIES } from '../utils/geo';

interface ProfilePageProps {
  user: User;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onLogout: () => void;
  onSwitchedUser: (user: User) => void;
}

export function ProfilePage({
  user,
  language,
  onChangeLanguage,
  onLogout,
  onSwitchedUser,
}: ProfilePageProps) {
  const customerProfile =
    user.role === 'customer' ? api.getCustomerProfile(user.id) : null;
  const workerProfile =
    user.role === 'worker' ? api.getWorkerProfile(user.id) : null;

  const [area, setArea] = useState(
    customerProfile?.area ?? workerProfile?.area ?? 'RS Puram'
  );
  const [address, setAddress] = useState(customerProfile?.address ?? '');
  const [price, setPrice] = useState(String(workerProfile?.pricePerVisit ?? 250));
  const [radius, setRadius] = useState(String(workerProfile?.radiusKm ?? 5));
  const [bio, setBio] = useState(workerProfile?.bio ?? '');
  const [savedNote, setSavedNote] = useState<string | null>(null);

  const handleSave = () => {
    const loc = NEIGHBORHOOD_LOCALITIES.find((l) => l.name === area);
    if (user.role === 'customer') {
      api.updateCustomerProfile(user.id, {
        area,
        address,
        ...(loc ? { lat: loc.lat, lng: loc.lng } : {}),
      });
    } else if (user.role === 'worker') {
      api.updateWorkerProfile(user.id, {
        area,
        pricePerVisit: Math.max(50, Number(price) || 250),
        radiusKm: Math.max(1, Number(radius) || 5),
        bio,
        ...(loc ? { lat: loc.lat, lng: loc.lng } : {}),
      });
    }
    setSavedNote('Profile updated.');
    window.setTimeout(() => setSavedNote(null), 2500);
  };

  const handleDemoSwitch = async (targetId: string) => {
    const nextUser = await api.switchToDemoUser(targetId);
    onSwitchedUser(nextUser);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="p-5 rounded-3xl bg-white border border-slate-200 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Avatar name={user.name} src={user.photo} sizeClass="w-14 h-14 text-base" />
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">{user.name}</h1>
            <p className="text-xs text-slate-600 font-mono-num">
              {user.role.toUpperCase()} · {user.phone}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="min-h-[44px] px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Log out</span>
        </button>
      </div>

      {/* Language Toggle */}
      <div className="p-5 rounded-3xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Globe className="w-5 h-5 text-slate-600" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">App Language</h2>
            <p className="text-xs text-slate-500">Switch between English and தமிழ்</p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => onChangeLanguage('en')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-bold ${
              language === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage('ta')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-bold ${
              language === 'ta' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            தமிழ்
          </button>
        </div>
      </div>

      {/* Editable Profile Settings */}
      {user.role !== 'admin' && (
        <div className="p-5 rounded-3xl bg-white border border-slate-200 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Service Area & Details</h2>

          {savedNote && (
            <p className="p-3 rounded-xl bg-emerald-50 text-xs font-bold text-emerald-800">
              {savedNote}
            </p>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Neighborhood Area
            </label>
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
            >
              {NEIGHBORHOOD_LOCALITIES.map((loc) => (
                <option key={loc.name} value={loc.name}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>

          {user.role === 'customer' ? (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Home Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Price per Visit (₹)
                  </label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Service Radius (km)
                  </label>
                  <input
                    type="number"
                    value={radius}
                    onChange={(e) => setRadius(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Bio</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="min-h-[46px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Save Changes</span>
          </button>
        </div>
      )}

      {/* Quick Demo Switcher for 1-Person End-to-End Testing */}
      <div className="p-5 rounded-3xl bg-white border border-slate-200 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-orange-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900">Quick Switch Demo Account</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              api.resetDemoData();
              setSavedNote('Sample data reset to initial state.');
            }}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Sample Data
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Switch roles immediately to test booking as a Customer, accepting as a Plumber, or approving workers as Admin.
        </p>

        <div className="grid sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleDemoSwitch('cust-1')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-orange-500 text-left text-xs font-bold text-slate-800"
          >
            Customer · Ananya Sharma (RS Puram)
          </button>
          <button
            type="button"
            onClick={() => handleDemoSwitch('wrk-1')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-orange-500 text-left text-xs font-bold text-slate-800"
          >
            Plumber · Rajesh Kumar (RS Puram)
          </button>
          <button
            type="button"
            onClick={() => handleDemoSwitch('wrk-4')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-orange-500 text-left text-xs font-bold text-slate-800"
          >
            Electrician · Karthik Subramanian
          </button>
          <button
            type="button"
            onClick={() => handleDemoSwitch('admin-1')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-orange-500 text-left text-xs font-bold text-slate-800"
          >
            Admin · Senthil Nathan
          </button>
        </div>
      </div>
    </div>
  );
}
