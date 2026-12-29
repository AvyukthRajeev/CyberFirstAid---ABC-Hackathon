import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  MessageSquareWarning,
  Moon,
  PhoneCall,
  Radar,
  ShieldCheck,
  ShieldPlus,
  Smartphone,
  Sun,
  UserX,
} from 'lucide-react';
import { readStorage, STORAGE_KEYS } from '../utils/storage';
import type { GoldenHourState } from '../types/incident';
import SlideCommit from '../components/SlideCommit';
import { SosPanicButton } from '../components/SosPanicButton';
import { useTheme } from '../context/ThemeContext';
import { LANG_OPTIONS, useLanguage } from '../context/LanguageContext';

const REASSURANCE_ITEMS = [
  {
    icon: Clock,
    title: 'First-hour action matters',
    detail: 'Structured 60-minute timer, SMS auto-fill, bank fraud lines, and On-Call reading mode.',
  },
  {
    icon: ShieldCheck,
    title: 'Calm & high-contrast',
    detail: 'Command Center dark mode + mobile-first large controls built for stressful moments.',
  },
  {
    icon: CheckCircle2,
    title: 'Real SHA-256 proof hash',
    detail: 'Evidence screenshots get a tamper-evident fingerprint computed directly on your device.',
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
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const savedGolden = readStorage<GoldenHourState | null>(STORAGE_KEYS.goldenHour, null);
  const activeTimer = savedGolden?.startedAt ? formatActiveTimer(savedGolden.startedAt) : null;

  const secondaryCards = [
    {
      to: '/panic?mode=account-hacked',
      title: t.cardHackedTitle,
      description: t.cardHackedSub,
      icon: UserX,
      accent: 'calm' as const,
    },
    {
      to: '/panic?mode=lost-phone',
      title: t.cardLostTitle,
      description: t.cardLostSub,
      icon: Smartphone,
      accent: 'calm' as const,
    },
    {
      to: '/scam-xray',
      title: t.cardScamTitle,
      description: t.cardScamSub,
      icon: MessageSquareWarning,
      accent: 'amber' as const,
    },
  ];

  return (
    <div className="flex flex-1 flex-col px-5 pt-6 pb-8 md:px-6 md:pt-12 md:pb-14">
      <div className="grid flex-1 grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center lg:gap-12">
        {/* Left: Brand / Hero / Quick helpline */}
        <header className="flex flex-col lg:col-span-5">
          {/* Mobile top brand + theme/lang controls */}
          <div className="flex items-center justify-between gap-2 md:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm dark:bg-red-600">
                <ShieldPlus className="h-6 w-6 stroke-[2.2]" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  CyberFirstAid
                </h1>
                <div className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse-soft" />
                  <span>{t.helplineReady}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-white/5">
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    className={[
                      'rounded-lg px-2 py-1 text-[10px] font-bold',
                      lang === opt.code
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'text-slate-500 dark:text-slate-400',
                    ].join(' ')}
                  >
                    {opt.short}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Light mode' : 'Dark mode'}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-amber-300"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Desktop brand eyebrow + large hero heading */}
          <div className="hidden md:block">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-xs dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
              <Lock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              <span>Free · Offline-ready · Data stays on device</span>
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white lg:text-[46px] lg:leading-[1.06]">
              CyberFirstAid
            </h1>
          </div>

          <p className="mt-4 text-[16px] leading-relaxed text-slate-600 dark:text-slate-300 md:text-lg">
            {t.tagline}
          </p>

          <p className="mt-3 rounded-2xl border border-slate-200/80 bg-white/80 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-slate-600 shadow-xs dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
            “We do not replace 1930 or cybercrime.gov.in. We get the victim’s case to them faster
            and more accurately, protect the evidence, and handle lockdown and follow-up.”
          </p>

          {/* Tactile SOS / Panic Button with physical push-down + ripple animation */}
          <div className="mt-5 w-full max-w-[340px]">
            <SosPanicButton
              label="SOS · PANIC BUTTON"
              sublabel="Start Golden Hour immediately"
              onTrigger={() => navigate('/golden-hour')}
            />
          </div>

          {activeTimer && (
            <Link
              to="/golden-hour"
              className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 transition hover:bg-amber-100/70 active:scale-[0.99] dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
            >
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-pulse-soft" />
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
              className="inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl bg-slate-900 px-6 text-sm font-extrabold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98] dark:bg-red-600 dark:hover:bg-red-500"
            >
              <PhoneCall className="h-4 w-4" />
              <span>{t.lostMoneyFooter}</span>
            </a>

            <Link
              to="/blast-radius"
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 shadow-xs transition hover:border-slate-300 hover:text-slate-900 active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <Radar className="h-4 w-4 text-slate-500 dark:text-slate-300" />
              <span>{t.blastLink}</span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>
        </header>

        {/* Right: "What happened?" + I Paid a Scammer FIRST (largest) + 3 cards */}
        <main className="flex flex-col lg:col-span-7">
          <h2 className="mb-3.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white md:mb-4 md:text-2xl">
            {t.whatHappened}
          </h2>

          {/* Card 1: Largest primary urgency card */}
          <Link
            to="/golden-hour"
            className="group mb-3.5 flex min-h-[112px] items-center gap-4 rounded-3xl border-2 border-red-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-red-300 hover:bg-red-50/40 hover:shadow-lg dark:border-red-500/40 dark:bg-[#111827] dark:hover:border-red-500/70 dark:hover:bg-red-950/30 sm:min-h-[126px] sm:p-6 active:scale-[0.98]"
          >
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-700 transition group-hover:bg-red-600 group-hover:text-white dark:bg-red-500/20 dark:text-red-400">
              <Clock className="h-8 w-8 stroke-[2.2]" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[20px] font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-[22px]">
                  {t.cardPaidTitle}
                </span>
                <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Golden Hour
                </span>
              </div>
              <p className="mt-1 text-[14.5px] font-medium text-slate-600 dark:text-slate-300">
                {t.cardPaidSub}
              </p>
            </div>

            <ChevronRight className="h-6 w-6 shrink-0 text-red-500 transition group-hover:translate-x-1 group-hover:text-red-700" />
          </Link>

          {/* Cards 2, 3, 4 */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {secondaryCards.map((card) => {
              const Icon = card.icon;
              const isAmber = card.accent === 'amber';

              return (
                <Link
                  key={card.to}
                  to={card.to}
                  className={[
                    'group flex min-h-[84px] items-center gap-4 rounded-2xl border bg-white p-4 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:bg-[#111827] sm:min-h-[146px] sm:flex-col sm:items-start sm:justify-between sm:p-4 active:scale-[0.98]',
                    isAmber
                      ? 'border-slate-200 hover:border-amber-300 hover:bg-amber-50/30 dark:border-white/10 dark:hover:border-amber-500/50 dark:hover:bg-amber-950/20'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:hover:border-white/25 dark:hover:bg-white/5',
                  ].join(' ')}
                >
                  <div
                    className={[
                      'flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl transition',
                      isAmber
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-200',
                    ].join(' ')}
                  >
                    <Icon className="h-6 w-6 stroke-[2]" />
                  </div>

                  <div className="min-w-0 flex-1 sm:w-full">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[16px] font-bold tracking-tight text-slate-900 dark:text-white">
                        {card.title}
                      </span>
                      <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700 dark:group-hover:text-white sm:block" />
                    </div>
                    <p className="mt-0.5 text-[13px] leading-snug text-slate-600 dark:text-slate-400">
                      {card.description}
                    </p>
                  </div>

                  <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 sm:hidden" />
                </Link>
              );
            })}
          </div>

          {/* Mobile BlastRadius link */}
          <div className="mt-5 flex justify-center sm:hidden">
            <Link
              to="/blast-radius"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition active:scale-95 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            >
              <Radar className="h-4 w-4 text-slate-500 dark:text-slate-300" />
              <span>{t.blastLink}</span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>

          {/* Mobile Swipe to call 1930 */}
          <div className="mt-6 flex flex-col items-center gap-2 sm:hidden">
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
            <p className="text-center text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.lostMoneyFooter}
            </p>
          </div>
        </main>
      </div>

      {/* Desktop calm reassurance strip */}
      <section className="mt-14 hidden grid-cols-3 gap-5 border-t border-slate-200/80 pt-8 dark:border-white/10 md:grid">
        {REASSURANCE_ITEMS.map(({ icon: Icon, title, detail }) => (
          <div
            key={title}
            className="flex items-start gap-3.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#111827]"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-200">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {detail}
              </p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
