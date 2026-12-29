import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  Clock,
  ExternalLink,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  UserX,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { PANIC_CHECKLISTS, TELECOM_HELPLINES } from '../data/panicChecklists';
import type { PanicModeType } from '../types/incident';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

function readModeParam(param: string | null): PanicModeType {
  return param === 'account-hacked' ? 'account-hacked' : 'lost-phone';
}

export default function PanicMode() {
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = readModeParam(searchParams.get('mode'));

  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(`${STORAGE_KEYS.panicPrefix}${mode}`, {})
  );

  // Sync checklist state when switching between Lost Phone & Account Hacked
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
  const doneCount = current.steps.filter((s) => checkedMap[s.id]).length;
  const pct = Math.round((doneCount / current.steps.length) * 100);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Panic Mode"
        subtitle={current.title}
        right={
          <button
            type="button"
            onClick={resetChecklist}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        }
      />

      <main className="grid flex-1 grid-cols-1 items-start gap-5 px-4 pt-4 pb-10 md:px-6 md:pt-5 lg:grid-cols-12 lg:gap-6">
        {/* Left sticky controls rail */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
        {/* Mode switcher */}
        <div
          role="tablist"
          aria-label="Emergency type"
          className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'lost-phone'}
            onClick={() => setMode('lost-phone')}
            className={[
              'flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition',
              mode === 'lost-phone'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900',
            ].join(' ')}
          >
            <Smartphone className="h-4 w-4" />
            <span>Lost Phone</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'account-hacked'}
            onClick={() => setMode('account-hacked')}
            className={[
              'flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition',
              mode === 'account-hacked'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900',
            ].join(' ')}
          >
            <UserX className="h-4 w-4" />
            <span>Account Hacked</span>
          </button>
        </div>

        {/* Calm guidance banner */}
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-extrabold text-slate-900">{current.title}</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{current.subtitle}</p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Containment progress</span>
              <span className="tabular-nums">
                {doneCount} / {current.steps.length} ({pct}%)
              </span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-700 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Telecom quick-dial for lost phone (desktop left rail placement) */}
        {mode === 'lost-phone' && (
          <section className="hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xs lg:block">
            <h3 className="text-sm font-bold text-slate-900">Quick-dial SIM block helplines</h3>
            <p className="mt-0.5 text-xs text-slate-500">Tap your mobile carrier from another phone</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {TELECOM_HELPLINES.map((op) => (
                <a
                  key={op.carrier}
                  href={`tel:${op.number}`}
                  className="flex min-h-[54px] flex-col items-start justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 transition hover:bg-slate-100"
                >
                  <span className="text-xs font-extrabold text-slate-900">{op.carrier}</span>
                  <span className="font-mono text-[11px] font-medium text-slate-600">
                    {op.display}
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        <Link
          to="/golden-hour"
          className="hidden min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.98] lg:flex"
        >
          <Clock className="h-4 w-4" />
          <span>Money taken? Open Golden Hour</span>
        </Link>
        </div>

        {/* Step cards */}
        <section
          className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:col-span-8 lg:grid-cols-1 xl:grid-cols-2"
          aria-label="Emergency steps"
        >
          {current.steps.map((step, index) => {
            const done = Boolean(checkedMap[step.id]);
            const isCritical = step.priority === 'critical' && !done;

            return (
              <div
                key={step.id}
                className={[
                  'rounded-2xl border bg-white p-4 shadow-xs transition',
                  done
                    ? 'border-teal-200 bg-teal-50/50'
                    : isCritical
                    ? 'border-amber-300'
                    : 'border-slate-200',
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
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : isCritical
                        ? 'border-amber-400 bg-amber-100 text-amber-900'
                        : 'border-slate-300 bg-slate-50 text-slate-800',
                    ].join(' ')}
                  >
                    {done ? <Check className="h-4 w-4 stroke-[3]" /> : index + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={[
                          'text-[15px] font-bold leading-snug',
                          done ? 'text-teal-900 line-through decoration-teal-600/50' : 'text-slate-900',
                        ].join(' ')}
                      >
                        {step.title}
                      </h3>
                      {isCritical && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-700">
                          Do first
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{step.detail}</p>
                    {step.tip && (
                      <p className="mt-2 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-slate-700">
                        {step.tip}
                      </p>
                    )}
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
                      {step.actionHref.startsWith('tel:') ? (
                        <PhoneCall className="h-3.5 w-3.5" />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5" />
                      )}
                      <span>{step.actionLabel}</span>
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Telecom quick-dial for lost phone (mobile placement) */}
        {mode === 'lost-phone' && (
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs lg:hidden">
            <h3 className="text-sm font-bold text-slate-900">Quick-dial SIM block helplines</h3>
            <p className="mt-0.5 text-xs text-slate-500">Tap your mobile carrier from another phone</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {TELECOM_HELPLINES.map((op) => (
                <a
                  key={op.carrier}
                  href={`tel:${op.number}`}
                  className="flex min-h-[54px] flex-col items-start justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 transition hover:bg-slate-100"
                >
                  <span className="text-xs font-extrabold text-slate-900">{op.carrier}</span>
                  <span className="font-mono text-[11px] font-medium text-slate-600">
                    {op.display}
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Urgent escape hatch to GoldenHour (mobile placement) */}
        <Link
          to="/golden-hour"
          className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.98] lg:hidden"
        >
          <Clock className="h-5 w-5" />
          <span>Money was taken? Open Golden Hour</span>
        </Link>
      </main>
    </div>
  );
}
