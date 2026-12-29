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
import SlideCommit from '../components/SlideCommit';

const PRIMARY_CARD = {
  to: '/golden-hour',
  title: 'I Paid a Scammer',
  description: 'Start the Golden Hour now',
  icon: Clock,
};

const SECONDARY_CARDS = [
  {
    to: '/panic?mode=account-hacked',
    title: 'Account Hacked',
    description: 'Take back control',
    icon: UserX,
    accent: 'calm' as const,
  },
  {
    to: '/panic?mode=lost-phone',
    title: 'Lost / Stolen Phone',
    description: 'Lock it before someone uses it',
    icon: Smartphone,
    accent: 'calm' as const,
  },
  {
    to: '/scam-xray',
    title: 'Suspicious Message',
    description: 'Check it before you click',
    icon: MessageSquareWarning,
    accent: 'amber' as const,
  },
];

const REASSURANCE_ITEMS = [
  {
    icon: Clock,
    title: 'First-hour action matters',
    detail: 'Structured 60-minute timer, SMS auto-fill, bank fraud lines, and ready call summary.',
  },
  {
    icon: ShieldCheck,
    title: 'Calm & high-contrast',
    detail: 'Built for stressed moments on phone or laptop — large buttons and clear step order.',
  },
  {
    icon: CheckCircle2,
    title: 'Real SHA-256 proof hash',
    detail: 'Evidence screenshots get a real digital fingerprint computed directly in your browser.',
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
  const PrimaryIcon = PRIMARY_CARD.icon;

  return (
    <div className="flex flex-1 flex-col px-5 pt-7 pb-8 md:px-6 md:pt-12 md:pb-14">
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

          <div className="hidden md:block">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-xs">
              <Lock className="h-3 w-3 text-slate-500" />
              <span>Free · Offline-ready · Data stays on device</span>
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 lg:text-[44px] lg:leading-[1.08]">
              CyberFirstAid
            </h1>
          </div>

          <p className="mt-4 text-[16px] leading-relaxed text-slate-600 md:text-lg">
            First aid for cyber incidents
          </p>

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
              <span>Lost money? Call 1930 now.</span>
            </a>

            <Link
              to="/blast-radius"
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 shadow-xs transition hover:border-slate-300 hover:text-slate-900 active:scale-[0.98]"
            >
              <Radar className="h-4 w-4 text-slate-500" />
              <span>What’s on your phone?</span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>
        </header>

        {/* Right: "What happened?" + I Paid a Scammer FIRST (largest) + 3 cards */}
        <main className="flex flex-col lg:col-span-7">
          <h2 className="mb-3.5 text-xl font-bold tracking-tight text-slate-900 md:mb-4 md:text-2xl">
            What happened?
          </h2>

          {/* Card 1: Largest primary urgency card */}
          <Link
            to={PRIMARY_CARD.to}
            className="group mb-3.5 flex min-h-[112px] items-center gap-4 rounded-3xl border-2 border-red-200 bg-white p-5 shadow-sm transition duration-150 hover:border-red-300 hover:bg-red-50/40 hover:shadow-md sm:min-h-[126px] sm:p-6 active:scale-[0.98]"
          >
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-700 transition group-hover:bg-red-600 group-hover:text-white">
              <PrimaryIcon className="h-8 w-8 stroke-[2.2]" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[20px] font-extrabold tracking-tight text-slate-900 sm:text-[22px]">
                  {PRIMARY_CARD.title}
                </span>
                <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Golden Hour
                </span>
              </div>
              <p className="mt-1 text-[14.5px] font-medium text-slate-600">
                {PRIMARY_CARD.description}
              </p>
            </div>

            <ChevronRight className="h-6 w-6 shrink-0 text-red-500 transition group-hover:translate-x-0.5 group-hover:text-red-700" />
          </Link>

          {/* Cards 2, 3, 4 */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:gap-3.5">
            {SECONDARY_CARDS.map((card) => {
              const Icon = card.icon;
              const isAmber = card.accent === 'amber';

              return (
                <Link
                  key={card.title}
                  to={card.to}
                  className={[
                    'group flex min-h-[84px] items-center gap-4 rounded-2xl border bg-white p-4 shadow-xs transition duration-150 sm:min-h-[144px] sm:flex-col sm:items-start sm:justify-between sm:p-4 active:scale-[0.98]',
                    isAmber
                      ? 'border-slate-200 hover:border-amber-300 hover:bg-amber-50/30 hover:shadow-md'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 hover:shadow-md',
                  ].join(' ')}
                >
                  <div
                    className={[
                      'flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl transition',
                      isAmber ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-800',
                    ].join(' ')}
                  >
                    <Icon className="h-6 w-6 stroke-[2]" />
                  </div>

                  <div className="min-w-0 flex-1 sm:w-full">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[16px] font-bold tracking-tight text-slate-900">
                        {card.title}
                      </span>
                      <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700 sm:block" />
                    </div>
                    <p className="mt-0.5 text-[13px] leading-snug text-slate-600">
                      {card.description}
                    </p>
                  </div>

                  <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700 sm:hidden" />
                </Link>
              );
            })}
          </div>

          {/* Smaller link to Blast Radius (mobile) */}
          <div className="mt-5 flex justify-center sm:hidden">
            <Link
              to="/blast-radius"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:text-slate-900 active:scale-95"
            >
              <Radar className="h-4 w-4 text-slate-500" />
              <span>What’s on your phone? (Blast Radius)</span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>

          {/* Mobile Footer: Swipe to call 1930 */}
          <div className="mt-7 flex flex-col items-center gap-2 sm:hidden">
            <SlideCommit
              label="Slide to call 1930"
              doneLabel="Calling 1930…"
              errorLabel="Could not dial"
              trackColor="#dc2626"
              handleColor="#ffffff"
              successColor="#15803d"
              dangerColor="#991b1b"
              width={320}
              height={58}
              radius={29}
              holdMs={1800}
              icon={<PhoneCall className="h-5 w-5 text-red-600" strokeWidth={2.4} />}
              onConfirm={() => {
                window.location.href = 'tel:1930';
              }}
            />
            <p className="text-center text-xs font-medium text-slate-500">
              Lost money? Slide to call National Cyber Crime Helpline (1930).
            </p>
          </div>
        </main>
      </div>

      {/* Desktop reassurance strip */}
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
