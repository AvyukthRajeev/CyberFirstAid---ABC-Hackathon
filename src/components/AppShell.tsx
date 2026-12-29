import { type ReactNode, useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Clock,
  Home,
  Moon,
  PhoneCall,
  Radar,
  ScanSearch,
  ShieldPlus,
  Sun,
} from 'lucide-react';
import SlideCommit from './SlideCommit';
import { SupportChatWidget } from './SupportChatWidget';
import { useTheme } from '../context/ThemeContext';
import { LANG_OPTIONS, useLanguage } from '../context/LanguageContext';
import { readStorage, STORAGE_KEYS } from '../utils/storage';
import type { GoldenHourState } from '../types/incident';

interface AppShellProps {
  children: ReactNode;
}

function getActiveTimerLabel(): string | null {
  const saved = readStorage<GoldenHourState | null>(STORAGE_KEYS.goldenHour, null);
  if (!saved?.startedAt) return null;
  const remainingSec = Math.max(0, 3600 - Math.floor((Date.now() - saved.startedAt) / 1000));
  if (remainingSec <= 0) return null;
  const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secs = String(remainingSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function AppShell({ children }: AppShellProps) {
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const [activeTimer, setActiveTimer] = useState<string | null>(() => getActiveTimerLabel());

  useEffect(() => {
    setActiveTimer(getActiveTimerLabel());
    const id = window.setInterval(() => setActiveTimer(getActiveTimerLabel()), 1000);
    return () => window.clearInterval(id);
  }, [location.pathname]);

  const navItems = [
    { to: '/', label: t.navHome, end: true },
    { to: '/golden-hour', label: t.navTimer, end: false },
    { to: '/panic?mode=lost-phone', label: t.navPanic, matchPath: '/panic' },
    { to: '/scam-xray', label: t.navScan, end: false },
    { to: '/blast-radius', label: t.navLock, end: false },
  ];

  const mobileTabs = [
    { to: '/', label: t.navHome, icon: Home, end: true },
    { to: '/golden-hour', label: 'Timer', icon: Clock, badge: activeTimer },
    { to: '/scam-xray', label: 'Scan', icon: ScanSearch },
    { to: '/blast-radius', label: 'Lock', icon: Radar },
  ];

  return (
    <div className="cfa-backdrop flex min-h-dvh w-full flex-col bg-[#F8FAFC] text-slate-900 transition-colors dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Desktop / Laptop glassmorphic top navbar */}
      <nav
        aria-label="Primary navigation"
        className="no-print sticky top-0 z-40 hidden border-b border-slate-200/80 bg-white/85 backdrop-blur-xl transition-colors dark:border-white/10 dark:bg-[#0B0F17]/80 md:block"
      >
        <div className="mx-auto flex h-[68px] max-w-[1220px] items-center justify-between gap-3 px-6">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs transition group-hover:bg-slate-800 dark:bg-red-600 dark:group-hover:bg-red-500">
              <ShieldPlus className="h-5 w-5 stroke-[2.2]" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                CyberFirstAid
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse-soft" />
                {t.helplineReady}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-white/10 dark:bg-white/5">
            {navItems.map((item) => {
              const isManualActive = item.matchPath
                ? location.pathname === item.matchPath
                : false;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => {
                    const active = item.matchPath ? isManualActive : isActive;
                    return [
                      'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition',
                      active
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-white/15 dark:text-white'
                        : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white',
                    ].join(' ');
                  }}
                >
                  <span>{item.label}</span>
                  {item.to === '/golden-hour' && activeTimer && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                      <Clock className="h-2.5 w-2.5" />
                      {activeTimer}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Language switcher */}
            <div
              role="group"
              aria-label="Language"
              className="hidden items-center rounded-xl border border-slate-200 bg-slate-100/90 p-0.5 lg:flex dark:border-white/10 dark:bg-white/5"
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  title={opt.label}
                  onClick={() => setLang(opt.code)}
                  className={[
                    'rounded-lg px-2 py-1 text-[11px] font-bold transition',
                    lang === opt.code
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-white/20 dark:text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                  ].join(' ')}
                >
                  {opt.short}
                </button>
              ))}
            </div>

            {/* Dark/Light toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Command Center dark mode'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-amber-300 dark:hover:bg-white/10"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Swipe-to-call 1930 slider */}
            <SlideCommit
              label="Slide to call 1930"
              doneLabel="Calling 1930…"
              errorLabel="Could not dial"
              trackColor="#dc2626"
              handleColor="#ffffff"
              successColor="#15803d"
              dangerColor="#991b1b"
              width={202}
              height={42}
              radius={21}
              holdMs={1800}
              icon={<PhoneCall className="h-4 w-4 text-red-600" strokeWidth={2.4} />}
              onConfirm={() => {
                window.location.href = 'tel:1930';
              }}
            />
          </div>
        </div>
      </nav>

      {/* Main content area */}
      <div className="print-full mx-auto flex w-full max-w-[1220px] flex-1 flex-col pb-24 md:pb-0">
        {children}
      </div>

      {/* Floating mobile bottom navigation dock */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed right-3 bottom-3 left-3 z-40 mx-auto max-w-[420px] md:hidden"
      >
        <div className="grid grid-cols-4 gap-1 rounded-2xl border border-slate-200/90 bg-white/92 p-1.5 shadow-xl shadow-slate-900/10 backdrop-blur-xl dark:border-white/10 dark:bg-[#111827]/92 dark:shadow-black/40">
          {mobileTabs.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                [
                  'relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10.5px] font-bold transition active:scale-95',
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-red-600 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10',
                ].join(' ')
              }
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{label}</span>
              {badge && (
                <span className="absolute top-1 right-1.5 h-2 w-2 rounded-full bg-amber-500 animate-pulse-soft" />
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Desktop footer */}
      <footer className="no-print mt-auto hidden border-t border-slate-200/80 bg-white/80 backdrop-blur-sm dark:border-white/10 dark:bg-[#0B0F17]/90 md:block">
        <div className="mx-auto flex max-w-[1220px] flex-wrap items-center justify-between gap-3 px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-medium">
            CyberFirstAid · {t.tagline}. Free 24×7 India Helpline:{' '}
            <a href="tel:1930" className="font-bold text-slate-800 hover:underline dark:text-white">
              1930
            </a>{' '}
            · Portal:{' '}
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-slate-800 hover:underline dark:text-white"
            >
              cybercrime.gov.in
            </a>
          </p>
          <p>Data stays on your device · Real SHA-256 evidence hashing</p>
        </div>
      </footer>
      {/* Floating calm AI support chat */}
      <SupportChatWidget />
    </div>
  );
}
