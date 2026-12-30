import { useState } from 'react';
import { Pill, ShieldCheck, CalendarClock, HeartHandshake, Loader2, ExternalLink } from 'lucide-react';
import { signInWithGoogle, signInWithGoogleRedirect } from '../lib/firebase.ts';

function getAuthErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code?: unknown }).code ?? '');
  }
  return '';
}

export function LoginView({
  onSignedIn,
  compact = false,
}: {
  onSignedIn: () => void;
  compact?: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setPopupBlocked(false);
    setLoading(true);
    try {
      await signInWithGoogle();
      onSignedIn();
    } catch (err) {
      const code = getAuthErrorCode(err);
      if (code === 'auth/popup-blocked') {
        setPopupBlocked(true);
        setError(
          'Your browser blocked the Google sign-in popup. Allow popups for this site, or use Redirect Sign-In / open the app in a new tab.',
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in popup was closed before completing login. Please try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('This preview domain is not yet authorized for Google Sign-In in Firebase Console.');
      } else {
        setError('Sign-in could not be completed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRedirectLogin = async () => {
    setError(null);
    setRedirecting(true);
    try {
      await signInWithGoogleRedirect();
    } catch {
      setRedirecting(false);
      setError('Redirect sign-in failed. Please try opening the app in a new tab.');
    }
  };

  return (
    <div className={`${compact ? 'min-h-[420px]' : 'min-h-screen'} bg-[#f4f7fb] flex flex-col lg:flex-row`}>
      {/* Left Calm Editorial Image Column */}
      <div className={`relative ${compact ? 'lg:w-[44%] min-h-[200px]' : 'lg:w-[52%] min-h-[300px] lg:min-h-screen'} overflow-hidden bg-sky-900`}>
        <img
          src="/src/assets/images/medicare_login_hero_1798619836401.jpg"
          alt="Sunlit senior care residence lounge"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/35 to-slate-900/15" />
        <div className="relative z-10 h-full flex flex-col justify-between p-8 sm:p-12 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/95 text-sky-700 flex items-center justify-center shadow-sm">
              <Pill className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">MediCare</span>
          </div>

          <div className="max-w-lg mt-12 lg:mt-0">
            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-white">
              Calm, dependable medication care for senior living homes.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-100 leading-relaxed">
              Coordinate residents, prescriptions, daily dosage schedules, stock alerts,
              emergency contacts, and family updates from one clear workspace.
            </p>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/25 pt-6 text-xs text-slate-100">
              <div className="flex items-center gap-2.5">
                <CalendarClock className="w-4 h-4 text-sky-200 shrink-0" />
                <span>4-slot daily rounds</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-200 shrink-0" />
                <span>Role-based access</span>
              </div>
              <div className="flex items-center gap-2.5">
                <HeartHandshake className="w-4 h-4 text-sky-200 shrink-0" />
                <span>Family portal updates</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sign-In Card Column */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-md">
          <p className="text-sm font-medium text-sky-700">Old Age Home Medication Management</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Sign in to MediCare
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Access your workspace as an Administrator, Registered Nurse, Caretaker,
            Physician, or authorized Family Member.
          </p>

          {error && (
            <div className="mt-5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 space-y-3">
              <p>{error}</p>
              {popupBlocked && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRedirectLogin}
                    disabled={redirecting}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:bg-sky-400"
                  >
                    {redirecting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Redirecting...</span>
                      </>
                    ) : (
                      <span>Try Redirect Sign-In</span>
                    )}
                  </button>
                  <a
                    href={typeof window !== 'undefined' ? window.location.href : '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    <span>Open App in New Tab</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleLogin}
            disabled={loading || redirecting}
            className="mt-8 w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white text-sm font-semibold transition-colors shadow-sm"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Continue with Google Account</span>
            )}
          </button>

          <button
            type="button"
            onClick={handleRedirectLogin}
            disabled={loading || redirecting}
            className="mt-3 w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
          >
            {redirecting ? 'Redirecting to Google...' : 'Sign in via Redirect instead'}
          </button>

          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-3">
              Supported staff & family roles
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-slate-700">
              <div>Admin · Full facility control</div>
              <div>Doctor · Approvals & consults</div>
              <div>Nurse · Rounds & inventory</div>
              <div>Caretaker · Tracking & alerts</div>
            </div>
            <p className="mt-4 text-xs text-slate-500 leading-relaxed">
              The first account to sign in is automatically granted Administrator access so
              you can assign roles and preview every module.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
