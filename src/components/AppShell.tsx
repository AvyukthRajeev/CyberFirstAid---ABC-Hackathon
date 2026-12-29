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
import RadarBg from './Radar';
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
    <div className="cfa-backdrop relative flex min-h-dvh w-full flex-col bg-[#F6F6F4] text-[#1A1D21] transition-colors dark:bg-[#0C0E11] dark:text-[#ECEEF2]">
      {/* Interactive 3D Radar background layer */}
      <div className="radar-backdrop" aria-hidden="true">
        <RadarBg
          color={isDark ? '#A855F7' : '#111827'}
          backgroundColor="transparent"
          mode="sweep"
          speed={0.48}
          trail={0.32}
          scale={1.08}
          ringCount={6}
          spokeCount={12}
          ticks={true}
          targets={5}
          clutter={isDark ? 0.18 : 0.18}
          glow={isDark ? 0.42 : 0.44}
          brightness={isDark ? 1.12 : 1.2}
          gridOpacity={isDark ? 1.18 : 1.32}
          lineWidth={isDark ? 1.1 : 1.2}
          tilt={56}
          centerX={0.5}
          centerY={0.56}
          mouseInteraction={true}
          parallax={true}
          intro={true}
          grain={0.02}
          fade={0.34}
          opacity={isDark ? 0.56 : 0.7}
          lightMode={!isDark}
        />
      </div>

      {/* Desktop / Laptop glassmorphic top navbar */}
      <nav
        aria-label="Primary navigation"
        className="no-print sticky top-0 z-40 hidden border-b border-[#E5E5E0]/70 bg-[#F6F6F4]/42 backdrop-blur-[3px] transition-colors dark:border-white/[0.07] dark:bg-[#0C0E11]/55 md:block"
      >
        <div className="mx-auto flex h-[68px] max-w-[1220px] items-center justify-between gap-3 px-6">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1A1D21] text-white shadow-xs transition group-hover:bg-[#2F353D] dark:border dark:border-white/12 dark:bg-[#1C2027] dark:text-[#ECEEF2] dark:group-hover:bg-[#252A33]">
              <ShieldPlus className="h-5 w-5 stroke-[2.2]" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-[#1A1D21] dark:text-[#ECEEF2]">
                CyberFirstAid
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#5C636E] dark:text-[#9CA3AF]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4F7A68] dark:bg-[#6FA695]" />
                {t.helplineReady}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1 rounded-2xl border border-[#E5E5E0]/80 bg-white/52 p-1 backdrop-blur-sm dark:border-white/8 dark:bg-white/4">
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
                        ? 'bg-[#1A1D21] text-white shadow-xs dark:bg-white/14 dark:text-[#E6E8EC]'
                        : 'text-[#5C636E] hover:bg-black/5 hover:text-[#1A1D21] dark:text-[#969DA8] dark:hover:bg-white/8 dark:hover:text-[#E6E8EC]',
                    ].join(' ');
                  }}
                >
                  <span>{item.label}</span>
                  {item.to === '/golden-hour' && activeTimer && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE9DD] px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#7C5A28] dark:bg-[#C8A26A]/20 dark:text-[#E0C394]">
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
              className="hidden items-center rounded-xl border border-[#E5E5E0]/80 bg-white/52 p-0.5 lg:flex dark:border-white/8 dark:bg-white/4"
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
                      ? 'bg-[#1A1D21] text-white shadow-xs dark:bg-white/16 dark:text-[#E6E8EC]'
                      : 'text-[#5C636E] hover:text-[#1A1D21] dark:text-[#969DA8] dark:hover:text-[#E6E8EC]',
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
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5E5E0]/80 bg-white/58 text-[#1A1D21] shadow-xs transition hover:bg-white/85 dark:border-white/8 dark:bg-white/5 dark:text-[#C8D0DB] dark:hover:bg-white/10"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Swipe-to-call 1930 slider */}
            <SlideCommit
              label="Slide to call 1930"
              doneLabel="Calling 1930…"
              errorLabel="Could not dial"
              trackColor="#9E3E39"
              handleColor="#ffffff"
              successColor="#3A6B5C"
              dangerColor="#7A2D29"
              width={202}
              height={42}
              radius={21}
              holdMs={1800}
              icon={<PhoneCall className="h-4 w-4 text-[#9E3E39]" strokeWidth={2.4} />}
              onConfirm={() => {
                window.location.href = 'tel:1930';
              }}
            />
          </div>
        </div>
      </nav>

      {/* Main content area */}
      <div className="print-full relative z-10 mx-auto flex w-full max-w-[1220px] flex-1 flex-col pb-24 md:pb-0">
        {children}
      </div>

      {/* Floating mobile bottom navigation dock */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed right-3 bottom-3 left-3 z-40 mx-auto max-w-[420px] md:hidden"
      >
        <div className="grid grid-cols-4 gap-1 rounded-2xl border border-[#E5E5E0]/75 bg-white/44 p-1.5 shadow-lg shadow-black/8 backdrop-blur-[3px] dark:border-white/[0.08] dark:bg-[#15181D]/62 dark:shadow-black/50">
          {mobileTabs.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                [
                  'relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10.5px] font-bold transition active:scale-95',
                  isActive
                    ? 'bg-[#1A1D21] text-white dark:bg-white/16 dark:text-[#E6E8EC]'
                    : 'text-[#5C636E] hover:bg-black/5 dark:text-[#969DA8] dark:hover:bg-white/10',
                ].join(' ')
              }
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{label}</span>
              {badge && (
                <span className="absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full bg-[#B5894B]" />
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Desktop footer */}
      <footer className="no-print relative z-10 mt-auto hidden border-t border-[#E5E5E0]/70 bg-[#F6F6F4]/40 backdrop-blur-[3px] dark:border-white/[0.07] dark:bg-[#0C0E11]/55 md:block">
        <div className="mx-auto flex max-w-[1220px] flex-wrap items-center justify-between gap-3 px-6 py-4 text-xs text-[#5C636E] dark:text-[#969DA8]">
          <p className="font-medium">
            CyberFirstAid · {t.tagline}. Free 24×7 India Helpline:{' '}
            <a href="tel:1930" className="font-bold text-[#1A1D21] hover:underline dark:text-[#E6E8EC]">
              1930
            </a>{' '}
            · Portal:{' '}
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#1A1D21] hover:underline dark:text-[#E6E8EC]"
            >
              cybercrime.gov.in
            </a>
          </p>
          <p>Private on-device tools · Official help: 1930</p>
        </div>
      </footer>
      {/* Floating calm AI support chat */}
      <SupportChatWidget />
    </div>
  );
}
