import { useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { TopBar } from './components/TopBar';
import type { AppTab } from './components/TopBar';
import { useWorkLinkSession } from './hooks/useWorkLink';
import { AdminPage } from './pages/AdminPage';
import { AuthScreen } from './pages/AuthScreen';
import { CustomerHome } from './pages/CustomerHome';
import { HistoryPage } from './pages/HistoryPage';
import { ProfilePage } from './pages/ProfilePage';
import { WorkerDashboard } from './pages/WorkerDashboard';
import { api } from './services/api';
import type { User } from './types';

export default function App() {
  const { user, language, setLanguage } = useWorkLinkSession();
  const [activeTab, setActiveTab] = useState<AppTab>('home');

  const handleAuthenticated = (loggedUser: User) => {
    setActiveTab(loggedUser.role === 'admin' ? 'admin' : 'home');
  };

  const handleLogout = () => {
    api.logout();
    setActiveTab('home');
  };

  if (!user) {
    return (
      <AuthScreen
        language={language}
        onChangeLanguage={setLanguage}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const effectiveTab: AppTab =
    user.role === 'admin' && activeTab !== 'profile' ? 'admin' : activeTab;

  const badgeCount =
    user.role === 'worker'
      ? api.getIncomingRequestsForWorker(user.id).length +
        (api.getActiveJobForWorker(user.id) ? 1 : 0)
      : api
          .getRequestsForCustomer(user.id)
          .filter((r) => r.status !== 'Cancelled' && !(r.status === 'Completed' && r.priceConfirmed))
          .length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <TopBar
        user={user}
        activeTab={effectiveTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
        language={language}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10">
        {user.role === 'admin' && effectiveTab === 'admin' && <AdminPage />}

        {user.role === 'customer' &&
          (effectiveTab === 'home' || effectiveTab === 'requests') && (
            <CustomerHome
              user={user}
              language={language}
              viewTab={effectiveTab}
              onSwitchToRequests={() => setActiveTab('requests')}
            />
          )}

        {user.role === 'worker' &&
          (effectiveTab === 'home' || effectiveTab === 'requests') && (
            <WorkerDashboard
              user={user}
              language={language}
              viewTab={effectiveTab}
              onSwitchToJobs={() => setActiveTab('requests')}
            />
          )}

        {effectiveTab === 'history' && user.role !== 'admin' && (
          <HistoryPage user={user} language={language} />
        )}

        {effectiveTab === 'profile' && (
          <ProfilePage
            user={user}
            language={language}
            onChangeLanguage={setLanguage}
            onLogout={handleLogout}
            onSwitchedUser={handleAuthenticated}
          />
        )}
      </main>

      <BottomNav
        role={user.role}
        activeTab={effectiveTab}
        onSelectTab={setActiveTab}
        language={language}
        badgeCount={badgeCount}
      />
    </div>
  );
}
