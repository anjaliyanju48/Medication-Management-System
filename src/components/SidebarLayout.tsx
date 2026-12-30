import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  Home,
  Users,
  Pill,
  FileText,
  CalendarClock,
  Bell,
  ClipboardCheck,
  Stethoscope,
  ShieldAlert,
  BarChart3,
  HeartHandshake,
  Settings,
  LogOut,
  LogIn,
  Menu,
  X,
  Volume2,
} from 'lucide-react';
import type { AppUser, NavPage, UserRole } from '../types.ts';

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  icon: typeof LayoutDashboard;
  allowedRoles: UserRole[];
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, allowedRoles: ['admin', 'nurse', 'caretaker', 'doctor'] },
  { id: 'residents', label: 'Residents', icon: Users, allowedRoles: ['admin', 'nurse', 'caretaker', 'doctor'] },
  { id: 'medicines', label: 'Medicine Management', icon: Pill, allowedRoles: ['admin', 'nurse', 'caretaker', 'doctor'] },
  { id: 'prescriptions', label: 'Prescriptions', icon: FileText, allowedRoles: ['admin', 'nurse', 'caretaker', 'doctor'] },
  { id: 'schedule', label: 'Medication Schedule', icon: CalendarClock, allowedRoles: ['admin', 'nurse', 'caretaker', 'doctor'] },
  { id: 'notifications', label: 'Notifications', icon: Bell, allowedRoles: ['admin', 'nurse', 'caretaker', 'doctor'] },
  { id: 'tracking', label: 'Medication Tracking', icon: ClipboardCheck, allowedRoles: ['admin', 'nurse', 'caretaker', 'doctor'] },
  { id: 'doctors', label: 'Doctor Management', icon: Stethoscope, allowedRoles: ['admin', 'nurse', 'doctor'] },
  { id: 'emergency', label: 'Emergency Management', icon: ShieldAlert, allowedRoles: ['admin', 'nurse', 'caretaker', 'doctor'] },
  { id: 'reports', label: 'Reports and Analytics', icon: BarChart3, allowedRoles: ['admin', 'nurse', 'doctor'] },
  { id: 'family', label: 'Family Portal', icon: HeartHandshake, allowedRoles: ['admin', 'nurse', 'doctor', 'family'] },
  { id: 'settings', label: 'Settings', icon: Settings, allowedRoles: ['admin', 'nurse', 'caretaker', 'doctor', 'family'] },
];

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  nurse: 'Registered Nurse',
  caretaker: 'Caretaker',
  doctor: 'Physician',
  family: 'Family Member',
};

export function SidebarLayout({
  user,
  effectiveRole,
  activePage,
  unreadCount,
  onNavigate,
  onGoHome,
  onLogout,
  onQuickVoiceTest,
  children,
}: {
  user: AppUser;
  effectiveRole: UserRole;
  activePage: NavPage;
  unreadCount: number;
  onNavigate: (page: NavPage) => void;
  onGoHome: () => void;
  onLogout: () => void;
  onQuickVoiceTest: () => void;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => item.allowedRoles.includes(effectiveRole));
  const currentNav = NAV_ITEMS.find((i) => i.id === activePage);

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-3">
        <button
          onClick={onGoHome}
          className="flex items-center gap-3 min-w-0 hover:opacity-85 transition-opacity"
          title="Back to Home page"
        >
          <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
            <Pill className="w-5 h-5" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-slate-900 whitespace-nowrap">
            MediCare
          </span>
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        <button
          onClick={() => {
            onGoHome();
            setMobileOpen(false);
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
        >
          <Home className="w-[18px] h-[18px] shrink-0 text-slate-400" />
          <span>Home</span>
        </button>
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-sky-50 text-sky-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-sky-600' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'notifications' && unreadCount > 0 && (
                <span className="font-mono text-xs font-semibold text-red-600 tabular-nums shrink-0">
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100 space-y-2">
        <div className="px-3 py-2">
          <p className="text-sm font-semibold text-slate-900 truncate">{user.fullName}</p>
          <p className="text-xs text-slate-500 truncate">{ROLE_LABELS[effectiveRole]}</p>
        </div>
        <button
          onClick={onLogout}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
            user.uid === 'preview'
              ? 'text-sky-700 hover:bg-sky-50'
              : 'text-slate-600 hover:bg-red-50 hover:text-red-700'
          }`}
        >
          {user.uid === 'preview' ? (
            <>
              <LogIn className="w-[18px] h-[18px] shrink-0" />
              <span>Sign In</span>
            </>
          ) : (
            <>
              <LogOut className="w-[18px] h-[18px] shrink-0" />
              <span>Logout</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f7fb] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-50">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate whitespace-nowrap">
              <span>MediCare</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-semibold text-slate-900">
                {currentNav?.label ?? 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {effectiveRole !== 'family' && (
              <button
                onClick={onQuickVoiceTest}
                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-100 rounded-lg hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-4 h-4" />
                <span>Voice Reminder</span>
              </button>
            )}
            <button
              onClick={() => onNavigate('emergency')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Emergency Desk</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
