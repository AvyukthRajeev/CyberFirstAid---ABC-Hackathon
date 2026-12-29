import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  Clock,
  ExternalLink,
  Radar,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  UserX,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { PANIC_CHECKLISTS, TELECOM_HELPLINES } from '../data/panicChecklists';
import { useLanguage } from '../context/LanguageContext';
import type { PanicModeType } from '../types/incident';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

function readModeParam(param: string | null): PanicModeType {
  if (param === 'account-hacked') return 'account-hacked';
  if (param === 'threatening') return 'threatening';
  return 'lost-phone';
}

export default function PanicMode() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = readModeParam(searchParams.get('mode'));

  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(`${STORAGE_KEYS.panicPrefix}${mode}`, {})
  );

  useEffect(() => {
    setCheckedMap(
      readStorage<Record<string, boolean>>(`${STORAGE_KEYS.panicPrefix}${mode}`, {})
    );
  }, [mode]);

  const toggleStep = (stepId: string) => {
    setCheckedMap((prev) => {
      const next = { ...prev, [stepId]: !prev[stepId] };
      writeStorage(`${STORAGE_KEYS.panicPrefix}${mode}`, next);
      return next;
    });
  };

  const resetChecklist = () => {
    setCheckedMap({});
    writeStorage(`${STORAGE_KEYS.panicPrefix}${mode}`, {});
  };

  const setMode = (nextMode: PanicModeType) => {
    setSearchParams({ mode: nextMode }, { replace: true });
  };

  const current = PANIC_CHECKLISTS[mode];
  const localizedTitle =
    mode === 'lost-phone'
      ? t.pmLostTitle
      : mode === 'account-hacked'
      ? t.pmHackedTitle
      : t.pmThreatTitle;
  const localizedSubtitle =
    mode === 'lost-phone'
      ? t.pmLostSub
      : mode === 'account-hacked'
      ? t.pmHackedSub
      : t.pmThreatSub;
  const doneCount = current.steps.filter((s) => checkedMap[s.id]).length;
  const pct = Math.round((doneCount / current.steps.length) * 100);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title={localizedTitle}
        subtitle={localizedSubtitle}
        right={
          <button
            type="button"
            onClick={resetChecklist}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.pmReset}</span>
          </button>
        }
      />

      <main className="grid flex-1 grid-cols-1 items-start gap-5 px-4 pt-4 pb-10 md:px-6 md:pt-5 lg:grid-cols-12 lg:gap-6">
        {/* Left sticky controls rail */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
          <div
            role="tablist"
            aria-label="Emergency type"
            className="grid grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-white/5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'lost-phone'}
              onClick={() => setMode('lost-phone')}
              className={[
                'flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1.5 text-[11px] font-bold transition sm:flex-row sm:gap-1.5',
                mode === 'lost-phone'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-white/15 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              ].join(' ')}
            >
              <Smartphone className="h-4 w-4 shrink-0" />
              <span>{t.pmTabLost}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'account-hacked'}
              onClick={() => setMode('account-hacked')}
              className={[
                'flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1.5 text-[11px] font-bold transition sm:flex-row sm:gap-1.5',
                mode === 'account-hacked'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-white/15 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              ].join(' ')}
            >
              <UserX className="h-4 w-4 shrink-0" />
              <span>{t.pmTabHacked}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'threatening'}
              onClick={() => setMode('threatening')}
              className={[
                'flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1.5 text-[11px] font-bold transition sm:flex-row sm:gap-1.5',
                mode === 'threatening'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              ].join(' ')}
            >
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{t.pmTabThreat}</span>
            </button>
          </div>

          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#111827]">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white dark:bg-red-600">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{localizedTitle}</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{localizedSubtitle}</p>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>Progress</span>
                <span className="tabular-nums">
                  {doneCount} of {current.steps.length} done ({pct}%)
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-teal-700 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </section>

          {mode === 'lost-phone' && (
            <section className="hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#111827] lg:block">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Mobile operator helplines
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Call from another phone to block SIM
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {TELECOM_HELPLINES.map((op) => (
                  <a
                    key={op.carrier}
                    href={`tel:${op.number}`}
                    className="flex min-h-[54px] flex-col items-start justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                  >
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {op.carrier}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      {op.display}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Primary doc CTA per mode (desktop) */}
          {mode === 'lost-phone' ? (
            <Link
              to="/blast-radius"
              className="hidden min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98] dark:border dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/15 lg:flex"
            >
              <Radar className="h-4 w-4" />
              <span>See what to lock first</span>
            </Link>
          ) : (
            <Link
              to="/golden-hour"
              className="hidden min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.98] lg:flex"
            >
              <Clock className="h-4 w-4" />
              <span>I lost money</span>
            </Link>
          )}
        </div>

        {/* Step cards */}
        <section
          className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:col-span-8 lg:grid-cols-1 xl:grid-cols-2"
          aria-label="Checklist steps"
        >
          {current.steps.map((step, index) => {
            const done = Boolean(checkedMap[step.id]);
            const isCritical = step.priority === 'critical' && !done;

            return (
              <div
                key={step.id}
                className={[
                  'rounded-2xl border bg-white p-4 shadow-xs transition dark:bg-[#111827]',
                  done
                    ? 'border-teal-200 bg-teal-50/50 dark:border-teal-500/40 dark:bg-teal-500/12'
                    : 'border-slate-200 dark:border-[#30485A]',
                ].join(' ')}
              >
                <button
                  type="button"
                  onClick={() => toggleStep(step.id)}
                  className="flex w-full items-start gap-3 text-left"
                >
                  <span
                    className={[
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-sm font-extrabold transition',
                      done
                        ? 'border-teal-600 bg-teal-600 text-white dark:border-[#43D9C3] dark:bg-[#43D9C3] dark:text-[#081522]'
                        : isCritical
                        ? 'border-red-300 bg-red-50 text-red-700 dark:border-[#43D9C3]/50 dark:bg-[#174C4D] dark:text-[#43D9C3]'
                        : 'border-slate-300 bg-slate-100 text-slate-900 dark:border-[#30485A] dark:bg-[#1B3041] dark:text-[#F2F7FA]',
                    ].join(' ')}
                  >
                    {done ? <Check className="h-4 w-4 stroke-[3]" /> : index + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <h3
                      className={[
                        'text-[15px] font-bold leading-snug',
                        done
                          ? 'text-teal-900 line-through decoration-teal-700 decoration-2 dark:text-teal-200 dark:decoration-teal-200'
                          : 'text-slate-900 dark:text-white',
                      ].join(' ')}
                    >
                      {step.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {step.detail}
                    </p>
                  </div>
                </button>

                {step.actionLabel && step.actionHref && (
                  <div className="mt-3 pl-11">
                    <a
                      href={step.actionHref}
                      target={step.actionExternal ? '_blank' : undefined}
                      rel={step.actionExternal ? 'noopener noreferrer' : undefined}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white transition hover:bg-slate-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>{step.actionLabel}</span>
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Mobile operator helplines */}
        {mode === 'lost-phone' && (
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#111827] lg:hidden">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Mobile operator helplines
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Call from another phone to block SIM
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {TELECOM_HELPLINES.map((op) => (
                <a
                  key={op.carrier}
                  href={`tel:${op.number}`}
                  className="flex min-h-[54px] flex-col items-start justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                >
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    {op.carrier}
                  </span>
                  <span className="font-mono text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {op.display}
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Primary doc CTA per mode (mobile) */}
        {mode === 'lost-phone' ? (
          <Link
            to="/blast-radius"
            className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98] dark:border dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/15 lg:hidden"
          >
            <Radar className="h-5 w-5" />
            <span>See what to lock first</span>
          </Link>
        ) : (
          <Link
            to="/golden-hour"
            className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.98] lg:hidden"
          >
            <Clock className="h-5 w-5" />
            <span>I lost money</span>
          </Link>
        )}
      </main>
    </div>
  );
}
