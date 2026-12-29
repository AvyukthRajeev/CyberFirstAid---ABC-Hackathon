import { type ReactNode, useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { Clock, PhoneCall, ShieldPlus } from 'lucide-react';
import SlideCommit from './SlideCommit';
import { ChatWidget } from './ChatWidget';
import { readStorage, STORAGE_KEYS } from '../utils/storage';
import type { GoldenHourState } from '../types/incident';

interface AppShellProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/golden-hour', label: 'Golden Hour', end: false },
  { to: '/panic?mode=lost-phone', label: 'Panic Mode', matchPath: '/panic' },
  { to: '/scam-xray', label: 'Scam X-Ray', end: false },
  { to: '/blast-radius', label: 'Blast Radius', end: false },
];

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
  const [activeTimer, setActiveTimer] = useState<string | null>(() => getActiveTimerLabel());

  useEffect(() => {
    setActiveTimer(getActiveTimerLabel());
    const id = window.setInterval(() => setActiveTimer(getActiveTimerLabel()), 1000);
    return () => window.clearInterval(id);
  }, [location.pathname]);

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#F8FAFC] text-slate-900">
      {/* Desktop / Laptop top navigation bar */}
      <nav
        aria-label="Primary navigation"
        className="no-print sticky top-0 z-40 hidden border-b border-slate-200/90 bg-white/90 backdrop-blur-md md:block"
      >
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs transition group-hover:bg-slate-800">
              <ShieldPlus className="h-5 w-5 stroke-[2.2]" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-slate-900">
              CyberFirstAid
            </span>
          </Link>

          <div className="flex items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-100/80 p-1">
            {NAV_ITEMS.map((item) => {
              const isManualActive = item.matchPath
                ? location.pathname === item.matchPath
                : false;

              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => {
                    const active = item.matchPath ? isManualActive : isActive;
                    return [
                      'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition',
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:bg-white/60 hover:text-slate-900',
                    ].join(' ');
                  }}
                >
                  <span>{item.label}</span>
                  {item.to === '/golden-hour' && activeTimer && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-amber-900">
                      <Clock className="h-2.5 w-2.5" />
                      {activeTimer}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>

          <div className="shrink-0">
            <SlideCommit
              label="Slide to call 1930"
              doneLabel="Calling 1930…"
              errorLabel="Could not dial"
              trackColor="#dc2626"
              handleColor="#ffffff"
              successColor="#15803d"
              dangerColor="#991b1b"
              width={208}
              height={44}
              radius={22}
              holdMs={1800}
              icon={<PhoneCall className="h-4 w-4 text-red-600" strokeWidth={2.4} />}
              onConfirm={() => {
                window.location.href = 'tel:1930';
              }}
            />
          </div>
        </div>
      </nav>

      {/* Main content area: seamless mobile full-bleed, centered wide desktop */}
      <div className="print-full mx-auto flex w-full max-w-[1180px] flex-1 flex-col">
        {children}
      </div>

      {/* Desktop footer */}
      <footer className="no-print mt-auto hidden border-t border-slate-200/80 bg-white md:block">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-6 py-4 text-xs text-slate-500">
          <p className="font-medium">
            CyberFirstAid · First aid for cyber incidents. Free 24×7 India Helpline:{' '}
            <a href="tel:1930" className="font-bold text-slate-800 hover:underline">
              1930
            </a>{' '}
            · Portal:{' '}
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-slate-800 hover:underline"
            >
              cybercrime.gov.in
            </a>
          </p>
          <p>Frontend MVP preview — data stays in your browser until backend connects.</p>
        </div>
      </footer>
      <ChatWidget />
    </div>
  );
}
