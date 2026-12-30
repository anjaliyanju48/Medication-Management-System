import {
  Bell,
  CalendarDays,
  ShieldCheck,
  UserCheck,
  ArrowRight,
  Check,
  Heart,
  User,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { NavPage } from '../types.ts';

function HeartHandsLogo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Heart outline */}
      <path
        d="M32 49C32 49 12 37.2 12 22.8C12 16.3 17 11.5 22.8 11.5C26.5 11.5 29.8 13.4 32 16.5C34.2 13.4 37.5 11.5 41.2 11.5C47 11.5 52 16.3 52 22.8C52 37.2 32 49 32 49Z"
        stroke="#0b5ea8"
        strokeWidth="3.2"
        fill="#e8f3fc"
      />
      {/* Medical Cross inside */}
      <path
        d="M28.5 21.5H35.5V27H41V34H35.5V39.5H28.5V34H23V27H28.5V21.5Z"
        fill="#1d72b8"
      />
      {/* Cupped hands base */}
      <path
        d="M11 33C11 45 20.5 53 28 54C24.5 49.5 19.5 43.5 18 35.5C16 34 13.5 32.5 11 33Z"
        fill="#1d72b8"
      />
      <path
        d="M53 33C53 45 43.5 53 36 54C39.5 49.5 44.5 43.5 46 35.5C48 34 50.5 32.5 53 33Z"
        fill="#1d72b8"
      />
    </svg>
  );
}

function MedicineAlarmIllustration() {
  return (
    <svg viewBox="0 0 360 260" fill="none" className="w-full h-auto max-w-[340px] mx-auto" aria-hidden="true">
      {/* Glowing heart backdrop */}
      <path
        d="M158 190C158 190 78 142 78 86C78 60 98 42 122 42C138 42 150 51 158 63C166 51 178 42 194 42C218 42 238 60 238 86C238 142 158 190 158 190Z"
        stroke="white"
        strokeWidth="6"
        strokeOpacity="0.72"
      />
      {/* Floating small blue heart */}
      <path
        d="M286 78C286 78 265 65 265 49C265 41 271 36 278 36C282 36 285 39 286 42C287 39 290 36 294 36C301 36 307 41 307 49C307 65 286 78 286 78Z"
        fill="#0b4e8e"
      />
      {/* Soft green leaves behind bottle */}
      <g fill="#2e7d32" opacity="0.88">
        <ellipse cx="64" cy="148" rx="18" ry="8" transform="rotate(-35 64 148)" />
        <ellipse cx="78" cy="126" rx="16" ry="7" transform="rotate(-62 78 126)" />
        <ellipse cx="52" cy="176" rx="16" ry="7" transform="rotate(-18 52 176)" />
        <ellipse cx="78" cy="168" rx="15" ry="7" transform="rotate(-55 78 168)" fill="#43a047" />
      </g>
      <path d="M58 205C64 176 72 152 84 118" stroke="#1b5e20" strokeWidth="3" strokeLinecap="round" />

      {/* Ground shadows */}
      <ellipse cx="145" cy="216" rx="68" ry="12" fill="#0b3563" fillOpacity="0.12" />
      <ellipse cx="246" cy="216" rx="54" ry="10" fill="#0b3563" fillOpacity="0.12" />

      {/* Medicine Bottle */}
      <rect x="98" y="92" width="96" height="122" rx="18" fill="white" stroke="#cbd5e1" strokeWidth="2" />
      <rect x="98" y="92" width="22" height="122" rx="11" fill="#f1f5f9" />
      {/* Bottle cap */}
      <rect x="108" y="64" width="76" height="28" rx="7" fill="#1d72b8" />
      <rect x="108" y="70" width="76" height="22" rx="6" fill="#2c84cc" />
      {[120, 132, 144, 156, 168, 178].map((x) => (
        <line key={x} x1={x} y1="68" x2={x} y2="88" stroke="#0b4e8e" strokeWidth="2" strokeOpacity="0.45" />
      ))}
      {/* Blue label + white medical cross */}
      <rect x="116" y="130" width="60" height="58" rx="8" fill="#1d72b8" />
      <rect x="140" y="142" width="12" height="34" rx="2" fill="white" />
      <rect x="129" y="153" width="34" height="12" rx="2" fill="white" />

      {/* Alarm Clock */}
      <path d="M210 120C202 110 212 96 226 102" fill="#0b3563" />
      <path d="M282 120C290 110 280 96 266 102" fill="#0b3563" />
      <line x1="220" y1="204" x2="210" y2="218" stroke="#0b3563" strokeWidth="7" strokeLinecap="round" />
      <line x1="272" y1="204" x2="282" y2="218" stroke="#0b3563" strokeWidth="7" strokeLinecap="round" />
      <circle cx="246" cy="164" r="49" fill="#1d72b8" stroke="#0b3563" strokeWidth="4" />
      <circle cx="246" cy="164" r="39" fill="#f0f7fe" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
        <line
          key={deg}
          x1="246"
          y1="130"
          x2="246"
          y2={deg % 90 === 0 ? '136' : '133'}
          stroke="#0b3563"
          strokeWidth={deg % 90 === 0 ? '3' : '1.5'}
          strokeLinecap="round"
          transform={`rotate(${deg} 246 164)`}
        />
      ))}
      <line x1="246" y1="164" x2="246" y2="140" stroke="#0b3563" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="246" y1="164" x2="262" y2="176" stroke="#1d72b8" strokeWidth="3" strokeLinecap="round" />
      <circle cx="246" cy="164" r="4.5" fill="#0b3563" />

      {/* Capsules & Tablets in foreground */}
      <g transform="rotate(-14 68 206)">
        <rect x="44" y="196" width="48" height="20" rx="10" fill="white" stroke="#cbd5e1" strokeWidth="1.5" />
        <path d="M44 206C44 200.5 48.5 196 54 196H68V216H54C48.5 216 44 211.5 44 206Z" fill="#1d72b8" />
      </g>
      <g transform="rotate(10 198 206)">
        <rect x="174" y="196" width="48" height="20" rx="10" fill="white" stroke="#cbd5e1" strokeWidth="1.5" />
        <path d="M198 196H212C217.5 196 222 200.5 222 206C222 211.5 217.5 216 212 216H198V196Z" fill="#1d72b8" />
      </g>
      <ellipse cx="102" cy="220" rx="16" ry="7" fill="white" stroke="#cbd5e1" strokeWidth="1.5" />
      <ellipse cx="164" cy="222" rx="16" ry="7" fill="white" stroke="#cbd5e1" strokeWidth="1.5" />
    </svg>
  );
}

export function HomePage({
  isSignedIn,
  onEnterWorkspace,
  onOpenSignIn,
}: {
  isSignedIn: boolean;
  onEnterWorkspace: (page?: NavPage) => void;
  onOpenSignIn: () => void;
}) {
  const [mobileMenu, setMobileMenu] = useState(false);

  const features = [
    {
      title: 'Smart Reminders',
      desc: 'Never miss a dose again',
      icon: Bell,
      target: 'schedule' as NavPage,
    },
    {
      title: 'Medication Schedule',
      desc: 'Plan & track easily',
      icon: CalendarDays,
      target: 'schedule' as NavPage,
    },
    {
      title: 'Caregiver Access',
      desc: 'Keep everyone informed',
      icon: UserCheck,
      target: 'family' as NavPage,
    },
    {
      title: 'Health Monitoring',
      desc: 'For a safer tomorrow',
      icon: ShieldCheck,
      target: 'reports' as NavPage,
    },
  ];

  const checklist = [
    'Add & manage resident medications',
    'Set personalized reminders',
    'Track dose history',
    'Get alerts for missed doses',
    'Easy access for staff & family',
  ];

  const steps = [
    {
      number: '01',
      title: 'Add Residents & Prescriptions',
      desc: 'Register resident profiles, allergies, emergency contacts, assigned doctors, and upload scanned prescriptions securely.',
    },
    {
      number: '02',
      title: 'Set 4-Slot Daily Schedules',
      desc: 'Organize morning, afternoon, evening, and night doses with spoken voice reminders for every nursing shift.',
    },
    {
      number: '03',
      title: 'Track Doses & Share Updates',
      desc: 'Record administrations with duplicate protection, monitor stock expiry alerts, export PDF reports, and keep families informed.',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#eef6fe] via-[#f7fbff] to-[#e9f3fc] text-[#0b2545] overflow-x-clip">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#f0f7fe]/90 backdrop-blur-md border-b border-sky-100/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-6">
          {/* Brand Zone */}
          <a href="#home" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <HeartHandsLogo className="w-10 h-10" />
            <div className="leading-none">
              <span className="font-serif font-bold text-2xl tracking-tight text-[#0b2545]">
                Med<span className="text-[#1d72b8]">Care</span>
              </span>
              <span className="block text-[10px] font-medium text-slate-600 mt-0.5">
                Care Today... Health Tomorrow
              </span>
            </div>
          </a>

          {/* Center Nav Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-700">
            <a
              href="#home"
              className="text-[#0b5ea8] font-semibold whitespace-nowrap shrink-0 hover:text-[#0b2545] transition-colors"
            >
              Home
            </a>
            <a href="#features" className="hover:text-[#0b5ea8] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#about" className="hover:text-[#0b5ea8] transition-colors whitespace-nowrap shrink-0">
              About
            </a>
            <a href="#how-it-works" className="hover:text-[#0b5ea8] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#contact" className="hover:text-[#0b5ea8] transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          {/* Right Auth Actions */}
          <div className="hidden sm:flex items-center gap-3 shrink-0">
            {isSignedIn ? (
              <button
                onClick={() => onEnterWorkspace('dashboard')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0b3563] text-white text-sm font-semibold hover:bg-[#08284a] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  onClick={onOpenSignIn}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white border border-[#0b3563]/30 text-[#0b2545] text-sm font-semibold hover:bg-sky-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <User className="w-4 h-4" />
                  <span>Login</span>
                </button>
                <button
                  onClick={onOpenSignIn}
                  className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#0b3563] text-white text-sm font-semibold hover:bg-[#08284a] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileMenu((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-[#0b2545] hover:bg-sky-100"
            aria-label="Toggle navigation menu"
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Nav Menu */}
        {mobileMenu && (
          <div className="lg:hidden bg-white border-b border-sky-100 px-5 py-4 space-y-3 text-sm font-medium text-slate-700">
            <a href="#home" onClick={() => setMobileMenu(false)} className="block py-1 text-[#0b5ea8]">Home</a>
            <a href="#features" onClick={() => setMobileMenu(false)} className="block py-1">Features</a>
            <a href="#about" onClick={() => setMobileMenu(false)} className="block py-1">About</a>
            <a href="#how-it-works" onClick={() => setMobileMenu(false)} className="block py-1">How It Works</a>
            <a href="#contact" onClick={() => setMobileMenu(false)} className="block py-1">Contact</a>
            <div className="pt-2 border-t border-slate-100 flex gap-3">
              <button
                onClick={() => {
                  setMobileMenu(false);
                  onOpenSignIn();
                }}
                className="flex-1 py-2.5 rounded-full border border-[#0b3563]/30 text-[#0b2545] font-semibold"
              >
                Login
              </button>
              <button
                onClick={() => {
                  setMobileMenu(false);
                  onEnterWorkspace('dashboard');
                }}
                className="flex-1 py-2.5 rounded-full bg-[#0b3563] text-white font-semibold"
              >
                Dashboard
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="home" className="relative pt-10 sm:pt-14 pb-8 sm:pb-12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-6 relative z-10">
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.12] tracking-tight text-[#0b2545]">
                Medication Management{' '}
                <span>
                  for a{' '}
                  <span className="text-[#1d72b8] relative inline-block">
                    Healthier &amp; Happier
                    <svg
                      viewBox="0 0 280 18"
                      fill="none"
                      className="absolute -bottom-2 left-0 w-full h-3.5 text-[#3b91d8]"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 13C72 4 196 3 276 11"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </span>{' '}
                Old Age Home
              </h1>

              <p className="mt-7 text-base sm:text-lg text-[#334e68] max-w-lg leading-relaxed">
                A smart and simple solution to track medications, set reminders and ensure
                timely care for our beloved seniors.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={() => onEnterWorkspace('dashboard')}
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#0b3563] text-white text-base font-semibold hover:bg-[#08284a] transition-all shadow-sm hover:shadow-md"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onEnterWorkspace('schedule')}
                  className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-white/90 border border-sky-200 text-[#0b3563] text-sm font-semibold hover:bg-white transition-colors"
                >
                  <span>View Schedule</span>
                </button>
              </div>

              <div className="mt-7 flex items-center gap-2.5 text-sm text-[#334e68]">
                <Heart className="w-4 h-4 text-[#1d72b8] shrink-0" />
                <span>Better Care</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span>Greater Comfort</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span>Healthier Lives</span>
              </div>
            </div>

            {/* Hero Visual */}
            <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
              {/* Decorative heart-line flourish */}
              <svg
                viewBox="0 0 220 70"
                fill="none"
                className="hidden sm:block absolute -top-10 left-8 w-52 h-16 text-[#1d72b8] z-20 pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M8 58C48 64 90 54 102 32C112 14 96 6 88 18C81 28 96 42 124 38C152 34 176 16 212 10"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>

              <div className="relative w-full max-w-[580px] aspect-[4/3] rounded-3xl overflow-hidden shadow-xl border-4 border-white/80 bg-sky-100">
                <img
                  src="/src/assets/images/medicare_login_hero_1798619836401.jpg"
                  alt="Warm sunlit senior living home lounge"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-[#e9f3fc]/60 via-transparent to-transparent" />
                {/* Subtle circular portrait inset highlighting resident wellness */}
                <div className="absolute bottom-5 left-5 flex items-center gap-3.5 bg-white/95 backdrop-blur-sm px-4 py-3 rounded-2xl shadow-md border border-sky-100">
                  <img
                    src="/src/assets/images/avatar_resident_portrait_1798619838135.jpg"
                    alt="Happy senior resident"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border-2 border-sky-100 shrink-0"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#0b2545]">Daily Medication Care</p>
                    <p className="text-xs text-slate-600">Morning, afternoon, evening &amp; night</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Floating Feature Bar */}
          <div
            id="features"
            className="mt-12 sm:mt-14 bg-white rounded-3xl shadow-[0_12px_40px_rgba(11,53,99,0.08)] border border-sky-100/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-sky-100 overflow-hidden"
          >
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.title}
                  onClick={() => onEnterWorkspace(item.target)}
                  className="px-6 py-7 flex flex-col items-center text-center hover:bg-sky-50/70 transition-colors group"
                >
                  <div className="w-14 h-14 rounded-full bg-[#e3f0fc] text-[#1d72b8] flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h2 className="font-serif text-lg font-bold text-[#0b2545]">{item.title}</h2>
                  <p className="text-sm text-slate-600 mt-1">{item.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Our Solution / About Section */}
      <section id="about" className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3 text-sm font-semibold text-[#1d72b8] mb-3">
              <span className="w-8 h-[2px] bg-[#1d72b8]" aria-hidden="true" />
              <span>Our Solution</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold leading-tight text-[#0b2545]">
              A Caring Companion for Senior Wellness
            </h2>
            <p className="mt-5 text-base text-[#334e68] leading-relaxed">
              MedCare helps old age homes and caregivers manage medications efficiently with
              reminders, real-time updates and easy tracking — because their health matters most.
            </p>
            <button
              onClick={() => onEnterWorkspace('dashboard')}
              className="mt-8 inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-white border border-[#1d72b8]/60 text-[#0b3563] text-sm font-semibold hover:bg-sky-50 transition-colors"
            >
              <span>Know More</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-3xl bg-gradient-to-br from-[#dcecf9] via-[#e8f3fc] to-[#cfe5f7] border border-sky-200/70 p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center shadow-sm">
              <div className="md:col-span-6 flex items-center justify-center">
                <MedicineAlarmIllustration />
              </div>
              <ul className="md:col-span-6 space-y-4">
                {checklist.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm sm:text-base text-[#0b2545] font-medium">
                    <span className="w-6 h-6 rounded-full bg-[#1d72b8] text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-sm font-semibold text-[#1d72b8]">How It Works</p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-[#0b2545]">
              Simple daily workflow for care teams
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step) => (
              <div
                key={step.number}
                className="bg-white/90 border border-sky-100 rounded-2xl p-7 shadow-sm"
              >
                <span className="font-mono text-sm font-semibold text-[#1d72b8]">{step.number}.</span>
                <h3 className="mt-3 font-serif text-xl font-bold text-[#0b2545]">{step.title}</h3>
                <p className="mt-2.5 text-sm text-[#334e68] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing Quote Banner & Footer */}
      <footer id="contact" className="mt-8 bg-gradient-to-r from-[#dcecf9] via-[#e7f2fc] to-[#d6e8f8] border-t border-sky-200/60">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center gap-6">
              <HeartHandsLogo className="w-14 h-14 shrink-0" />
              <div className="w-px h-14 bg-[#1d72b8]/35 hidden sm:block" aria-hidden="true" />
              <p className="font-serif italic text-xl sm:text-2xl text-[#0b2545] max-w-md leading-snug">
                Because every senior deserves care, on time and with love.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
              <button
                onClick={() => onEnterWorkspace('dashboard')}
                className="px-5 py-2.5 rounded-full bg-[#0b3563] text-white font-semibold hover:bg-[#08284a] transition-colors"
              >
                Open Dashboard
              </button>
              <button
                onClick={() => onEnterWorkspace('emergency')}
                className="px-5 py-2.5 rounded-full bg-white text-[#0b3563] border border-sky-200 font-semibold hover:bg-sky-50 transition-colors"
              >
                Emergency Desk
              </button>
              <button
                onClick={() => onEnterWorkspace('family')}
                className="px-5 py-2.5 rounded-full bg-white text-[#0b3563] border border-sky-200 font-semibold hover:bg-sky-50 transition-colors"
              >
                Family Portal
              </button>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-sky-200/70 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <p>© {new Date().getFullYear()} MedCare — Old Age Home Medication Management System.</p>
            <p>Support Desk: care@medicarehome.org · 24/7 Emergency Hotline: +1 (800) 555-0199</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
