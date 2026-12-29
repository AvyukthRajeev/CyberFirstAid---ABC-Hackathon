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
  ShieldAlert,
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
    title: 'Act fast in the first hour',
    detail: '60-minute guide, SMS auto-fill, bank fraud numbers, and a clear script for your 1930 call.',
  },
  {
    icon: ShieldCheck,
    title: 'Calm & easy to read',
    detail: 'High-contrast screen with large, clear buttons built for stressful moments.',
  },
  {
    icon: CheckCircle2,
    title: 'Proof that stays untouched',
    detail: 'Screenshots get a digital fingerprint on your device so your evidence cannot be altered.',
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
    <div className="flex flex-1 flex-col px-5 pt-6 pb-8 md:px-6 md:pt-10 md:pb-14">
      {/* Centered SOS / Panic Button focal point */}
      <div className="mb-7 flex w-full justify-center md:mb-10">
        <div className="w-full max-w-[340px]">
          <SosPanicButton
            label="SOS · PANIC BUTTON"
            sublabel="Start Golden Hour immediately"
            onTrigger={() => navigate('/golden-hour')}
          />
        </div>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center lg:gap-12">
        {/* Left: Brand / Hero / Quick helpline */}
        <header className="flex flex-col lg:col-span-5">
          {/* Mobile top brand + theme/lang controls */}
          <div className="flex items-center justify-between gap-2 md:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1A1D21] text-white shadow-sm dark:border dark:border-white/12 dark:bg-[#1C2027] dark:text-[#ECEEF2]">
                <ShieldPlus className="h-6 w-6 stroke-[2.2]" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#1A1D21] dark:text-[#ECEEF2]">
                  CyberFirstAid
                </h1>
                <div className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5C636E] dark:text-[#9CA3AF]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#4F7A68] dark:bg-[#6FA695]" />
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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E0]/80 bg-white/58 px-3 py-1 text-xs font-semibold text-[#5C636E] shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-white/5 dark:text-[#969DA8]">
              <Lock className="h-3 w-3 text-[#4F7A68] dark:text-[#7AA896]" />
              <span>Free · Private tools · 24×7 India</span>
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-[#1A1D21] dark:text-[#E6E8EC] lg:text-[46px] lg:leading-[1.06]">
              CyberFirstAid
            </h1>
          </div>

          <p className="mt-4 text-[16px] leading-relaxed text-[#5C636E] dark:text-[#969DA8] md:text-lg">
            {t.tagline}
          </p>

          <p className="mt-3 rounded-2xl border border-[#E5E5E0]/80 bg-white/58 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#5C636E] shadow-xs backdrop-blur-md dark:border-white/8 dark:bg-[#171A20]/56 dark:text-[#969DA8]">
            Official help is always 1930 and cybercrime.gov.in. We help you report faster, save
            proof, and lock down your accounts.
          </p>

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
              className="inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl bg-[#1A1D21] px-6 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#2F353D] active:scale-[0.98] dark:border dark:border-[#C26B63]/45 dark:bg-[#8C3B36] dark:text-[#F5EAE9] dark:hover:bg-[#A04741]"
            >
              <PhoneCall className="h-4 w-4" />
              <span>{t.lostMoneyFooter}</span>
            </a>

            <Link
              to="/blast-radius"
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-[#E5E5E0]/80 bg-white/60 px-5 text-sm font-bold text-[#1A1D21] shadow-xs backdrop-blur-md transition hover:border-[#CBCBC4] hover:bg-white/80 active:scale-[0.98] dark:border-white/10 dark:bg-[#171A20]/56 dark:text-[#E6E8EC] dark:hover:bg-[#1F232B]/72"
            >
              <Radar className="h-4 w-4 text-[#5C636E] dark:text-[#969DA8]" />
              <span>{t.blastLink}</span>
              <ChevronRight className="h-4 w-4 text-[#8E95A0]" />
            </Link>
          </div>
        </header>

        {/* Right: "What happened?" + I Paid a Scammer FIRST (largest) + 3 cards */}
        <main className="flex flex-col lg:col-span-7">
          <h2 className="mb-3.5 text-xl font-bold tracking-tight text-[#1A1D21] dark:text-[#E6E8EC] md:mb-4 md:text-2xl">
            {t.whatHappened}
          </h2>

          {/* Card 1: Largest primary urgency card */}
          <Link
            to="/golden-hour"
            className="group mb-3.5 flex min-h-[112px] items-center gap-4 rounded-3xl border border-[#D9B8B5]/85 bg-white/66 p-5 shadow-xs backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-[#B98580] hover:bg-white/82 hover:shadow-md dark:border-[#9E3E39]/40 dark:bg-[#171A20]/62 dark:hover:border-[#C26A64]/60 dark:hover:bg-[#1D2027]/78 sm:min-h-[126px] sm:p-6 active:scale-[0.98]"
          >
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#F4E6E5] text-[#8E3631] transition group-hover:bg-[#9E3E39] group-hover:text-white dark:bg-[#9E3E39]/22 dark:text-[#D48A85]">
              <Clock className="h-8 w-8 stroke-[2.2]" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[20px] font-extrabold tracking-tight text-[#1A1D21] dark:text-[#E6E8EC] sm:text-[22px]">
                  {t.cardPaidTitle}
                </span>
                <span className="rounded-full bg-[#9E3E39] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Golden Hour
                </span>
              </div>
              <p className="mt-1 text-[14.5px] font-medium text-[#5C636E] dark:text-[#969DA8]">
                {t.cardPaidSub}
              </p>
            </div>

            <ChevronRight className="h-6 w-6 shrink-0 text-[#9E3E39]/80 transition group-hover:translate-x-1 group-hover:text-[#9E3E39]" />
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
                    'group flex min-h-[84px] items-center gap-4 rounded-2xl border bg-white/60 p-4 shadow-xs backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:bg-white/78 hover:shadow-md dark:bg-[#171A20]/56 dark:hover:bg-[#1D2027]/74 sm:min-h-[146px] sm:flex-col sm:items-start sm:justify-between sm:p-4 active:scale-[0.98]',
                    isAmber
                      ? 'border-[#E5E5E0] hover:border-[#CBB692] dark:border-white/8 dark:hover:border-[#C8A26A]/45'
                      : 'border-[#E5E5E0] hover:border-[#C8C8C1] dark:border-white/8 dark:hover:border-white/20',
                  ].join(' ')}
                >
                  <div
                    className={[
                      'flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl transition',
                      isAmber
                        ? 'bg-[#F2ECE0] text-[#7C5A28] dark:bg-[#C8A26A]/18 dark:text-[#D9BA8A]'
                        : 'bg-[#EEEEEA] text-[#2F353D] dark:bg-white/8 dark:text-[#C8D0DB]',
                    ].join(' ')}
                  >
                    <Icon className="h-6 w-6 stroke-[2]" />
                  </div>

                  <div className="min-w-0 flex-1 sm:w-full">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[16px] font-bold tracking-tight text-[#1A1D21] dark:text-[#E6E8EC]">
                        {card.title}
                      </span>
                      <ChevronRight className="hidden h-4 w-4 shrink-0 text-[#8E95A0] transition group-hover:translate-x-0.5 group-hover:text-[#1A1D21] dark:group-hover:text-[#E6E8EC] sm:block" />
                    </div>
                    <p className="mt-0.5 text-[13px] leading-snug text-[#5C636E] dark:text-[#969DA8]">
                      {card.description}
                    </p>
                  </div>

                  <ChevronRight className="h-5 w-5 shrink-0 text-[#8E95A0] transition group-hover:translate-x-0.5 sm:hidden" />
                </Link>
              );
            })}
          </div>

          {/* Card 5: Digital arrest / sextortion panic shortcut */}
          <Link
            to="/panic?mode=threatening"
            className="group mt-3.5 flex min-h-[72px] items-center gap-3.5 rounded-2xl border border-[#8E95A0]/25 bg-white/55 px-4 py-3.5 shadow-xs backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-[#9E3E39]/45 hover:bg-white/75 dark:border-white/12 dark:bg-[#1E2228]/55 dark:hover:border-[#9E3E39]/60 dark:hover:bg-[#1E2228]/78 active:scale-[0.98]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#9E3E39]/12 text-[#9E3E39] dark:bg-[#9E3E39]/25 dark:text-[#E59893]">
              <ShieldAlert className="h-5 w-5 stroke-[2]" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold tracking-tight text-[#1A1D21] dark:text-[#E6E8EC]">
                {t.cardThreatTitle}
              </span>
              <span className="block text-[12.5px] text-[#5C636E] dark:text-[#969DA8]">
                {t.cardThreatSub}
              </span>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#9E3E39] transition group-hover:translate-x-0.5" />
          </Link>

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
              trackColor="#9E3E39"
              handleColor="#ffffff"
              successColor="#3A6B5C"
              dangerColor="#7A2D29"
              width={320}
              height={58}
              radius={29}
              holdMs={1800}
              icon={<PhoneCall className="h-5 w-5 text-[#9E3E39]" strokeWidth={2.4} />}
              onConfirm={() => {
                window.location.href = 'tel:1930';
              }}
            />
            <p className="text-center text-xs font-medium text-[#5C636E] dark:text-[#969DA8]">
              {t.lostMoneyFooter}
            </p>
          </div>
        </main>
      </div>

      {/* Desktop calm reassurance strip */}
      <section className="mt-14 hidden grid-cols-3 gap-5 border-t border-[#E5E5E0]/90 pt-8 dark:border-white/8 md:grid">
        {REASSURANCE_ITEMS.map(({ icon: Icon, title, detail }) => (
          <div
            key={title}
            className="flex items-start gap-3.5 rounded-2xl border border-[#E5E5E0]/80 bg-white/58 p-4 shadow-xs backdrop-blur-md dark:border-white/8 dark:bg-[#171A20]/55"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEEEEA] text-[#2F353D] dark:bg-white/8 dark:text-[#C8D0DB]">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#1A1D21] dark:text-[#E6E8EC]">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5C636E] dark:text-[#969DA8]">
                {detail}
              </p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
