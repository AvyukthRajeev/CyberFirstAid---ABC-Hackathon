import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Fingerprint,
  Lock,
  Radar,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { LoadingCard } from '../components/LoadingCard';
import type {
  BlastRadiusAnswers,
  BlastRadiusReport,
  ExposureDomain,
  TriageAnswer,
} from '../types/incident';
import { calculateBlastRadius } from '../utils/blastRadiusEngine';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

interface SavedBlastState {
  answers: BlastRadiusAnswers;
  report: BlastRadiusReport | null;
  checkedActions: Record<string, boolean>;
}

const EMPTY_ANSWERS: BlastRadiusAnswers = {
  sharedOtp: null,
  enteredUpiPin: null,
  installedRemoteApp: null,
  clickedPhishingLink: null,
  sharedKycDocs: null,
  reusedPassword: null,
};

const QUESTIONS: {
  key: keyof BlastRadiusAnswers;
  label: string;
  hint: string;
}[] = [
  {
    key: 'enteredUpiPin',
    label: 'Did you enter your UPI PIN or card CVV?',
    hint: 'Including during a "refund", "cashback", or verification request.',
  },
  {
    key: 'sharedOtp',
    label: 'Did you read out or forward any OTP?',
    hint: 'SMS OTP, WhatsApp code, or bank login code.',
  },
  {
    key: 'installedRemoteApp',
    label: 'Did you install an APK or screen-share app?',
    hint: 'e.g. AnyDesk, TeamViewer, QuickSupport, RustDesk, or link APK.',
  },
  {
    key: 'clickedPhishingLink',
    label: 'Did you enter a login/password on a link?',
    hint: 'Fake bank KYC, courier, electricity bill, or job portal.',
  },
  {
    key: 'sharedKycDocs',
    label: 'Did you send Aadhaar, PAN, or a selfie?',
    hint: 'Unmasked ID photos shared over WhatsApp or Telegram.',
  },
  {
    key: 'reusedPassword',
    label: 'Do you reuse that password on email/banking?',
    hint: 'If one site gets breached, attackers try the same login elsewhere.',
  },
];

const DOMAIN_ICONS: Record<ExposureDomain['id'], typeof Wallet> = {
  money: Wallet,
  device: Smartphone,
  accounts: Lock,
  identity: Fingerprint,
};

export default function BlastRadius() {
  const [saved, setSaved] = useState<SavedBlastState>(() =>
    readStorage<SavedBlastState>(STORAGE_KEYS.blastRadius, {
      answers: EMPTY_ANSWERS,
      report: null,
      checkedActions: {},
    })
  );
  const [isCalculating, setIsCalculating] = useState(false);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.blastRadius, saved);
  }, [saved]);

  const answeredCount = QUESTIONS.filter((q) => saved.answers[q.key] !== null).length;

  const setAnswer = (key: keyof BlastRadiusAnswers, value: TriageAnswer) => {
    setSaved((prev) => ({
      ...prev,
      answers: { ...prev.answers, [key]: value },
    }));
  };

  const handleCalculate = () => {
    setIsCalculating(true);
    window.setTimeout(() => {
      const report = calculateBlastRadius(saved.answers);
      setSaved((prev) => ({ ...prev, report }));
      setIsCalculating(false);
    }, 650);
  };

  const toggleAction = (id: string) => {
    setSaved((prev) => ({
      ...prev,
      checkedActions: {
        ...prev.checkedActions,
        [id]: !prev.checkedActions[id],
      },
    }));
  };

  const handleReset = () => {
    setSaved({
      answers: EMPTY_ANSWERS,
      report: null,
      checkedActions: {},
    });
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Blast Radius"
        subtitle="Check what else is exposed"
        right={
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        }
      />

      <main className="grid flex-1 grid-cols-1 items-start gap-5 px-4 pt-4 pb-10 md:px-6 md:pt-5 lg:grid-cols-12 lg:gap-6">
        {/* Left column: Questionnaire */}
        <div className="flex flex-col gap-4 lg:col-span-5">
        {/* Intro */}
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white">
              <Radar className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Quick exposure check
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Answer 6 quick questions to see which parts of your digital life need locking down
                first. Everything stays on your device.
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>Progress</span>
            <span className="tabular-nums">
              {answeredCount} / {QUESTIONS.length} answered
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-slate-900 transition-all duration-300"
              style={{ width: `${(answeredCount / QUESTIONS.length) * 100}%` }}
            />
          </div>
        </section>

        {/* Questions */}
        <section className="space-y-3" aria-label="Exposure questions">
          {QUESTIONS.map((q, idx) => {
            const val = saved.answers[q.key];
            return (
              <div
                key={q.key}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <p className="text-sm font-bold text-slate-900">
                  <span className="mr-1.5 text-slate-400">{idx + 1}.</span>
                  {q.label}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">{q.hint}</p>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'yes', label: 'Yes' },
                      { id: 'unsure', label: 'Not sure' },
                      { id: 'no', label: 'No' },
                    ] as const
                  ).map((opt) => {
                    const active = val === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAnswer(q.key, opt.id)}
                        className={[
                          'min-h-[46px] rounded-xl border text-xs font-bold transition active:scale-[0.98]',
                          active && opt.id === 'yes'
                            ? 'border-red-600 bg-red-600 text-white'
                            : active && opt.id === 'unsure'
                            ? 'border-amber-500 bg-amber-500 text-white'
                            : active && opt.id === 'no'
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100',
                        ].join(' ')}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>

        <button
          type="button"
          disabled={isCalculating || answeredCount === 0}
          onClick={handleCalculate}
          className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50 active:scale-[0.98]"
        >
          <Radar className="h-5 w-5" />
          <span>{saved.report ? 'Recalculate Exposure Map' : 'Calculate Blast Radius'}</span>
        </button>
        </div>

        {/* Right column: Exposure Risk Map */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-7">
        {isCalculating && (
          <LoadingCard
            title="Mapping your exposure..."
            subtitle="Checking UPI, device, email & identity risk domains."
          />
        )}

        {/* Calm desktop empty state before calculation */}
        {!saved.report && !isCalculating && (
          <section className="hidden flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 p-12 text-center lg:flex">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <Radar className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">Your exposure map appears here</h2>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
              Answer the 6 quick triage questions on the left, then calculate your Blast Radius to
              prioritize Money/UPI, Device, Email/Social, and Identity protection steps.
            </p>
          </section>
        )}

        {/* Exposure Map Result */}
        {saved.report && !isCalculating && (
          <section className="space-y-4" aria-live="polite">
            <div
              className={[
                'rounded-3xl border p-4 shadow-sm',
                saved.report.overallLevel === 'high'
                  ? 'border-red-300 bg-red-50/70'
                  : saved.report.overallLevel === 'suspicious'
                  ? 'border-amber-300 bg-amber-50/70'
                  : 'border-teal-300 bg-teal-50/70',
              ].join(' ')}
            >
              <div className="flex items-start gap-2.5">
                {saved.report.overallLevel === 'low' ? (
                  <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-teal-700" />
                ) : (
                  <AlertTriangle
                    className={[
                      'mt-0.5 h-6 w-6 shrink-0',
                      saved.report.overallLevel === 'high' ? 'text-red-600' : 'text-amber-700',
                    ].join(' ')}
                  />
                )}
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {saved.report.overallLevel === 'high'
                      ? 'High Exposure — Contain Now'
                      : saved.report.overallLevel === 'suspicious'
                      ? 'Moderate Exposure — Review Today'
                      : 'Low Exposure — Stay Vigilant'}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-800">
                    {saved.report.summary}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {saved.report.domains.map((domain) => {
              const Icon = DOMAIN_ICONS[domain.id];
              return (
                <div
                  key={domain.id}
                  className={[
                    'rounded-2xl border bg-white p-4 shadow-xs',
                    domain.level === 'high'
                      ? 'border-red-200'
                      : domain.level === 'suspicious'
                      ? 'border-amber-200'
                      : 'border-slate-200',
                  ].join(' ')}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={[
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                          domain.level === 'high'
                            ? 'bg-red-100 text-red-700'
                            : domain.level === 'suspicious'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-teal-100 text-teal-800',
                        ].join(' ')}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{domain.title}</h4>
                        <p className="text-[11.5px] font-semibold text-slate-600">
                          {domain.headline}
                        </p>
                      </div>
                    </div>
                    <span
                      className={[
                        'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                        domain.level === 'high'
                          ? 'bg-red-100 text-red-700'
                          : domain.level === 'suspicious'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-teal-100 text-teal-800',
                      ].join(' ')}
                    >
                      {domain.level === 'high'
                        ? 'Act now'
                        : domain.level === 'suspicious'
                        ? 'Caution'
                        : 'Low'}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    {domain.explanation}
                  </p>

                  <ul className="mt-3 space-y-2">
                    {domain.actions.map((act) => {
                      const done = Boolean(saved.checkedActions[act.id]);
                      return (
                        <li key={act.id} className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => toggleAction(act.id)}
                            className={[
                              'flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left text-xs transition',
                              done
                                ? 'border-teal-200 bg-teal-50/60 text-teal-900'
                                : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100',
                            ].join(' ')}
                          >
                            <span
                              className={[
                                'mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border',
                                done
                                  ? 'border-teal-700 bg-teal-700 text-white'
                                  : 'border-slate-300 bg-white',
                              ].join(' ')}
                            >
                              {done && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span className={done ? 'line-through opacity-80' : 'font-medium'}>
                              {act.text}
                            </span>
                          </button>
                          {act.route && act.routeLabel && (
                            <Link
                              to={act.route}
                              className="inline-flex items-center gap-1 pl-1 text-[11.5px] font-bold text-slate-900 underline underline-offset-2"
                            >
                              <span>{act.routeLabel}</span>
                              <ChevronRight className="h-3.5 w-3.5" />
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
            </div>
          </section>
        )}
        </div>
      </main>
    </div>
  );
}
