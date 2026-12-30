import { useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Loader2, LogIn } from 'lucide-react';
import { auth, authFetch, completeGoogleRedirect, logOut } from './lib/firebase.ts';
import { speakReminder } from './lib/voice.ts';
import { SidebarLayout } from './components/SidebarLayout.tsx';
import { Modal } from './components/Modal.tsx';
import { ToastContainer, type ToastMessage } from './components/Toast.tsx';
import { LoginView } from './pages/LoginView.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { ResidentsPage } from './pages/ResidentsPage.tsx';
import { MedicinesPage } from './pages/MedicinesPage.tsx';
import { PrescriptionsPage } from './pages/PrescriptionsPage.tsx';
import { SchedulePage } from './pages/SchedulePage.tsx';
import { NotificationsPage } from './pages/NotificationsPage.tsx';
import { TrackingPage } from './pages/TrackingPage.tsx';
import { DoctorsPage } from './pages/DoctorsPage.tsx';
import { EmergencyPage } from './pages/EmergencyPage.tsx';
import { ReportsPage } from './pages/ReportsPage.tsx';
import { FamilyPortalPage } from './pages/FamilyPortalPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import type { AppUser, NavPage, UserRole } from './types.ts';

const PREVIEW_USER: AppUser = {
  id: 0,
  uid: 'preview',
  email: 'guest@medicarehome.org',
  fullName: 'Preview Mode',
  role: 'admin',
  phone: null,
  active: true,
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [showHome, setShowHome] = useState(true);
  const [unreadCount, setUnreadCount] = useState(5);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [showSignInModal, setShowSignInModal] = useState(false);

  const addToast = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const syncProfile = useCallback(async () => {
    setSyncError(null);
    if (!auth.currentUser) {
      setUser(null);
      setAuthReady(true);
      return;
    }
    try {
      const resp = await authFetch('/api/me');
      if (!resp.ok) {
        const d = await resp.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to verify account session.');
      }
      const data = await resp.json();
      const loadedUser = data.user as AppUser;
      setUser(loadedUser);
      setShowSignInModal(false);
      setShowHome(false);
      if (loadedUser.role === 'family') {
        setActivePage('family');
      }
    } catch (err) {
      console.error('Profile sync error:', err);
      setSyncError(err instanceof Error ? err.message : 'Unable to connect to server.');
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    completeGoogleRedirect().catch(() => {
      // ignore when not returning from redirect
    });
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        syncProfile();
      } else {
        setUser(null);
        setPreviewRole(null);
        setSyncError(null);
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [syncProfile]);

  const handleLogout = async () => {
    if (!user) {
      setShowSignInModal(true);
      return;
    }
    await logOut();
    setUser(null);
    setPreviewRole(null);
    setActivePage('dashboard');
    addToast('info', 'Signed out. Viewing preview mode.');
  };

  const handleQuickVoiceReminder = async () => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const resp = await authFetch(`/api/schedules?date=${today}`);
      const data = await resp.json();
      const pending = (data.schedules ?? []).filter((s: { todayLog?: unknown }) => !s.todayLog);
      if (pending.length > 0) {
        const next = pending[0];
        const ok = speakReminder(
          `Upcoming medication reminder. For ${next.residentName} in Room ${next.residentRoom}, please give ${next.medicineName}, ${next.dosage}, scheduled for ${next.scheduledTime}.`,
          { enabled: true, rate: 0.95, pitch: 1 },
        );
        addToast(
          'info',
          ok
            ? `Announcing next dose: ${next.residentName} — ${next.medicineName}`
            : `Next dose: ${next.residentName} — ${next.medicineName} (${next.scheduledTime})`,
        );
      } else {
        addToast('success', 'All scheduled medications for today are completed.');
      }
    } catch {
      addToast('error', 'Unable to fetch upcoming reminder.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f4f7fb] text-slate-600 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-sky-600" />
        <p className="text-sm font-medium">Loading MediCare...</p>
      </div>
    );
  }

  if (syncError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f7fb] p-6">
        <div className="bg-white border border-red-200 rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <h1 className="text-lg font-bold text-slate-900">Unable to load your workspace</h1>
          <p className="text-sm text-red-700">{syncError}</p>
          <div className="flex justify-center gap-3">
            <button onClick={() => syncProfile()} className="px-4 py-2 text-sm font-semibold text-white bg-sky-600 rounded-xl">
              Retry
            </button>
            <button onClick={handleLogout} className="px-4 py-2 text-sm border border-slate-200 rounded-xl">
              Continue in Preview
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isPreview = !user;
  const activeUser = user ?? PREVIEW_USER;
  const effectiveRole: UserRole = previewRole ?? activeUser.role;

  if (showHome) {
    return (
      <>
        <HomePage
          isSignedIn={!isPreview}
          onEnterWorkspace={(targetPage = 'dashboard') => {
            setActivePage(targetPage);
            setShowHome(false);
          }}
          onOpenSignIn={() => setShowSignInModal(true)}
        />
        <Modal
          open={showSignInModal}
          title="Sign in to MediCare"
          subtitle="Connect your Google account to save changes and access the live PostgreSQL database."
          onClose={() => setShowSignInModal(false)}
          size="xl"
        >
          <div className="-m-6 overflow-hidden rounded-b-2xl">
            <LoginView
              compact
              onSignedIn={() => {
                syncProfile();
              }}
            />
          </div>
        </Modal>
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  return (
    <>
      <SidebarLayout
        user={activeUser}
        effectiveRole={effectiveRole}
        activePage={activePage}
        unreadCount={unreadCount}
        onNavigate={(page) => setActivePage(page)}
        onGoHome={() => setShowHome(true)}
        onLogout={handleLogout}
        onQuickVoiceTest={handleQuickVoiceReminder}
      >
        {isPreview && (
          <div className="mb-5 px-4 py-3 rounded-xl bg-sky-50 border border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-sky-900">
            <span>
              <strong>Preview Mode:</strong> Showing sample facility records so you can explore the Home dashboard and every sidebar page right away. Sign in with Google to connect to the live PostgreSQL database and save changes.
            </span>
            <button
              onClick={() => setShowSignInModal(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          </div>
        )}

        {!isPreview && previewRole && (
          <div className="mb-5 px-4 py-2.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between text-xs text-sky-900">
            <span>
              Previewing interface as <strong className="capitalize">{previewRole}</strong> (your account remains Administrator).
            </span>
            <button
              onClick={() => setPreviewRole(null)}
              className="font-semibold text-sky-700 hover:underline"
            >
              Exit Preview
            </button>
          </div>
        )}

        {activePage === 'dashboard' && (
          <DashboardPage onNavigate={setActivePage} onUnreadCount={setUnreadCount} />
        )}
        {activePage === 'residents' && (
          <ResidentsPage role={effectiveRole} onToast={addToast} />
        )}
        {activePage === 'medicines' && (
          <MedicinesPage role={effectiveRole} onToast={addToast} />
        )}
        {activePage === 'prescriptions' && (
          <PrescriptionsPage role={effectiveRole} onToast={addToast} />
        )}
        {activePage === 'schedule' && (
          <SchedulePage role={effectiveRole} staffName={activeUser.fullName} onToast={addToast} />
        )}
        {activePage === 'notifications' && (
          <NotificationsPage onToast={addToast} onUnreadCount={setUnreadCount} />
        )}
        {activePage === 'tracking' && (
          <TrackingPage defaultStaffName={activeUser.fullName} onToast={addToast} />
        )}
        {activePage === 'doctors' && (
          <DoctorsPage role={effectiveRole} onToast={addToast} />
        )}
        {activePage === 'emergency' && (
          <EmergencyPage role={effectiveRole} onToast={addToast} />
        )}
        {activePage === 'reports' && <ReportsPage onToast={addToast} />}
        {activePage === 'family' && (
          <FamilyPortalPage role={effectiveRole} onToast={addToast} />
        )}
        {activePage === 'settings' && (
          <SettingsPage
            user={activeUser}
            previewRole={previewRole}
            onPreviewRole={setPreviewRole}
            onUserUpdated={setUser}
            onToast={addToast}
          />
        )}
      </SidebarLayout>

      <Modal
        open={showSignInModal}
        title="Sign in to MediCare"
        subtitle="Connect your Google account to save changes and access the live PostgreSQL database."
        onClose={() => setShowSignInModal(false)}
        size="xl"
      >
        <div className="-m-6 overflow-hidden rounded-b-2xl">
          <LoginView
            compact
            onSignedIn={() => {
              syncProfile();
            }}
          />
        </div>
      </Modal>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}
