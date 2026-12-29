import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  MessageSquareWarning,
  PhoneCall,
  Radar,
  ShieldCheck,
  ShieldPlus,
  Smartphone,
  UserX,
} from 'lucide-react';
import { readStorage, STORAGE_KEYS } from '../utils/storage';
import type { GoldenHourState } from '../types/incident';

const INCIDENT_CARDS = [
  {
    to: '/panic?mode=lost-phone',
    title: 'Lost / Stolen Phone',
    description: 'Lock device, block SIM & protect UPI',
    icon: Smartphone,
    accent: 'calm' as const,
  },
  {
    to: '/panic?mode=account-hacked',
    title: 'Account Hacked',
    description: 'Kick out attacker & secure 2FA',
    icon: UserX,
    accent: 'calm' as const,
  },
  {
    to: '/scam-xray',
    title: 'Suspicious Message',
    description: 'Scan SMS, WhatsApp text or link',
    icon: MessageSquareWarning,
    accent: 'amber' as const,
  },
  {
    to: '/golden-hour',
    title: 'I Paid a Scammer',
    description: 'Start 60-min UPI fraud recovery protocol',
    icon: Clock,
    accent: 'red' as const,
    badge: 'Golden Hour',
  },
];

const REASSURANCE_ITEMS = [
  {
    icon: Clock,
    title: 'First-hour action matters',
    detail: 'Structured 60-minute timer, SMS auto-fill, bank helpline lookup, and 1930 call script.',
  },
  {
    icon: ShieldCheck,
    title: 'Calm & high-contrast',
    detail: 'Built for stressed moments on phone or laptop — large buttons and clear step order.',
  },
  {
    icon: CheckCircle2,
    title: 'Saved locally on device',
    detail: 'Your progress survives refresh without sending personal details to any server yet.',
  },
];

function formatActiveTimer(startedAt: number): string | null {
  const remainingSec = Math.max(0, 3600 - Math.floor((Date.now() - startedAt) / 1000));
  if (remainingSec <= 0) return null;
  const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secs = String(remainingSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function Home() {
  const savedGolden = readStorage<GoldenHourState | null>(STORAGE_KEYS.goldenHour, null);
  const activeTimer = savedGolden?.startedAt ? formatActiveTimer(savedGolden.startedAt) : null;

  return (
    <div className="flex flex-1 flex-col px-5 pt-7 pb-8 md:px-6 md:pt-12 md:pb-14">
      {/* Responsive split on desktop: Hero left / Incident cards right */}
      <div className="grid flex-1 grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center lg:gap-12">
        {/* Left: Brand / Hero / Quick helpline */}
        <header className="flex flex-col lg:col-span-5">
          <div className="flex items-center gap-3 md:hidden">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
              <ShieldPlus className="h-6 w-6 stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                CyberFirstAid
              </h1>
              <div className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <Lock className="h-3 w-3" />
                <span>Private · Saved on your device</span>
              </div>
            </div>
          </div>

          {/* Desktop brand eyebrow + large hero heading */}
          <div className="hidden md:block">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-xs">
              <Lock className="h-3 w-3 text-slate-500" />
              <span>Free · Offline-ready · Data stays on device</span>
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 lg:text-[44px] lg:leading-[1.08]">
              CyberFirstAid
            </h1>
          </div>

          <p className="mt-4 text-[15px] leading-relaxed text-slate-600 md:text-lg md:leading-relaxed">
            First aid for cyber incidents. Golden Hour protocol for UPI fraud recovery.
          </p>

          {/* Active Golden Hour resume pill */}
          {activeTimer && (
            <Link
              to="/golden-hour"
              className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 transition hover:bg-amber-100/70 active:scale-[0.99]"
            >
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-600 animate-pulse-soft" />
                <span className="text-sm font-semibold">Golden Hour timer active</span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums">
                <span>{activeTimer}</span>
                <ChevronRight className="h-4 w-4" />
              </div>
            </Link>
          )}

          {/* Desktop primary emergency actions */}
          <div className="mt-7 hidden flex-col items-start gap-3 sm:flex sm:flex-row sm:items-center lg:flex-col lg:items-stretch xl:flex-row xl:items-center">
            <a
              href="tel:1930"
              className="inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl bg-slate-900 px-6 text-sm font-extrabold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98]"
            >
              <PhoneCall className="h-4 w-4" />
              <span>Emergency Helpline · 1930</span>
            </a>

            <Link
              to="/blast-radius"
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 shadow-xs transition hover:border-slate-300 hover:text-slate-900 active:scale-[0.98]"
            >
              <Radar className="h-4 w-4 text-slate-500" />
              <span>Blast Radius check</span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>
        </header>

        {/* Right: "What happened?" + 4 cards */}
        <main className="flex flex-col lg:col-span-7">
          <h2 className="mb-3.5 text-xl font-bold tracking-tight text-slate-900 md:mb-4 md:text-2xl">
            What happened?
          </h2>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
            {INCIDENT_CARDS.map((card) => {
              const Icon = card.icon;
              const isRed = card.accent === 'red';
              const isAmber = card.accent === 'amber';

              return (
                <Link
                  key={card.title}
                  to={card.to}
                  className={[
                    'group flex min-h-[88px] items-center gap-4 rounded-2xl border bg-white p-4 shadow-xs transition duration-150 sm:min-h-[146px] sm:flex-col sm:items-start sm:justify-between sm:p-5 active:scale-[0.98]',
                    isRed
                      ? 'border-red-200 hover:border-red-300 hover:bg-red-50/40 hover:shadow-md'
                      : isAmber
                      ? 'border-slate-200 hover:border-amber-300 hover:bg-amber-50/30 hover:shadow-md'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 hover:shadow-md',
                  ].join(' ')}
                >
                  <div className="flex shrink-0 items-center justify-between sm:w-full">
                    <div
                      className={[
                        'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl transition',
                        isRed
                          ? 'bg-red-100 text-red-700'
                          : isAmber
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-800',
                      ].join(' ')}
                    >
                      <Icon className="h-7 w-7 stroke-[2]" />
                    </div>
                    {card.badge && (
                      <span className="hidden rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white sm:inline-flex">
                        {card.badge}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 sm:w-full">
                    <div className="flex flex-wrap items-center gap-2 sm:justify-between">
                      <span className="text-[17px] font-bold tracking-tight text-slate-900">
                        {card.title}
                      </span>
                      {card.badge && (
                        <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white sm:hidden">
                          {card.badge}
                        </span>
                      )}
                      <ChevronRight className="hidden h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700 sm:block" />
                    </div>
                    <p className="mt-0.5 text-[13.5px] leading-snug text-slate-600">
                      {card.description}
                    </p>
                  </div>

                  <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700 sm:hidden" />
                </Link>
              );
            })}
          </div>

          {/* Mobile BlastRadius link & bottom helpline */}
          <div className="mt-5 flex justify-center sm:hidden">
            <Link
              to="/blast-radius"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:text-slate-900 active:scale-95"
            >
              <Radar className="h-4 w-4 text-slate-500" />
              <span>Check my exposure (Blast Radius)</span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>

          <div className="mt-7 sm:hidden">
            <a
              href="tel:1930"
              className="flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl bg-slate-900 px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98]"
            >
              <PhoneCall className="h-5 w-5" />
              <span>Emergency Helpline · Call 1930</span>
            </a>
            <p className="mt-2.5 text-center text-[11.5px] leading-relaxed text-slate-500">
              Free 24×7 India National Cyber Crime Helpline.
              <br />
              Frontend MVP preview — local demo data until backend connects.
            </p>
          </div>
        </main>
      </div>

      {/* Desktop calm reassurance strip */}
      <section className="mt-14 hidden grid-cols-3 gap-5 border-t border-slate-200/80 pt-8 md:grid">
        {REASSURANCE_ITEMS.map(({ icon: Icon, title, detail }) => (
          <div
            key={title}
            className="flex items-start gap-3.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{detail}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
