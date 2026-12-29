import { Fragment, type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Lock,
  ScanSearch,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useLanguage } from '../context/LanguageContext';
import { SAMPLE_SCAM_MESSAGES } from '../data/samples';
import { runScamXRay } from '../services/api';
import type { ScamAnalysisResult, ScamFlag } from '../types/incident';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

const MAX_MESSAGE_CHARS = 3000;

function getRiskLabel(level: ScamAnalysisResult['level']): string {
  if (level === 'high') return 'High';
  if (level === 'suspicious') return 'Medium';
  return 'No known red flags';
}

function getRiskBadgeText(level: ScamAnalysisResult['level']): string {
  if (level === 'high') return 'High: do not click, reply or pay.';
  if (level === 'suspicious') return 'Medium: check before you act.';
  return 'No known red flags: still verify before acting.';
}

function renderHighlightedMessage(
  text: string,
  flags: ScamFlag[],
  activeFlagIdx: number | null
): ReactNode {
  if (!text) return null;

  const ranges: { start: number; end: number; severity: ScamFlag['severity']; flagIdx: number }[] = [];
  const lowerText = text.toLowerCase();

  flags.forEach((flag, flagIdx) => {
    if (flag.severity === 'safe') return;
    const quote = flag.label?.trim();
    if (!quote || quote.length < 2) return;

    const idx = lowerText.indexOf(quote.toLowerCase());
    if (idx !== -1) {
      const end = idx + quote.length;
      const overlaps = ranges.some((r) => idx < r.end && end > r.start);
      if (!overlaps) {
        ranges.push({ start: idx, end, severity: flag.severity, flagIdx });
      }
    }
  });

  if (ranges.length === 0) {
    return <span>{text}</span>;
  }

  ranges.sort((a, b) => a.start - b.start);

  const nodes: ReactNode[] = [];
  let cursor = 0;

  for (const r of ranges) {
    if (r.start > cursor) {
      nodes.push(<Fragment key={`t-${cursor}`}>{text.slice(cursor, r.start)}</Fragment>);
    }
    const isActive = activeFlagIdx === r.flagIdx;
    nodes.push(
      <mark
        key={`m-${r.start}`}
        id={`xray-quote-${r.flagIdx}`}
        className={[
          'rounded px-1 py-0.5 font-semibold transition',
          r.severity === 'critical'
            ? 'bg-red-200/90 text-red-950 dark:bg-red-500/35 dark:text-red-100'
            : 'bg-amber-200/90 text-amber-950 dark:bg-amber-500/35 dark:text-amber-100',
          isActive ? 'quote-highlight-active ring-2 ring-red-500' : '',
        ].join(' ')}
      >
        {text.slice(r.start, r.end)}
      </mark>
    );
    cursor = r.end;
  }

  if (cursor < text.length) {
    nodes.push(<Fragment key={`t-${cursor}`}>{text.slice(cursor)}</Fragment>);
  }

  return nodes;
}

function ScamXRaySkeleton() {
  return (
    <section
      role="status"
      aria-live="polite"
      className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#111827]"
    >
      <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-red-500" />
        <span>Checking for warning signs…</span>
      </div>
      <div className="skeleton-shimmer mt-4 h-12 w-full rounded-2xl" />
      <div className="skeleton-shimmer mt-4 h-24 w-full rounded-2xl" />
      <div className="mt-4 space-y-2.5">
        <div className="skeleton-shimmer h-14 w-full rounded-2xl" />
        <div className="skeleton-shimmer h-14 w-11/12 rounded-2xl" />
        <div className="skeleton-shimmer h-14 w-4/5 rounded-2xl" />
      </div>
    </section>
  );
}

export default function ScamXRay() {
  const { t } = useLanguage();
  const [textInput, setTextInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ScamAnalysisResult | null>(null);
  const [activeFlagIdx, setActiveFlagIdx] = useState<number | null>(null);
  const [sharedToast, setSharedToast] = useState(false);
  const [history, setHistory] = useState<ScamAnalysisResult[]>(() =>
    readStorage<ScamAnalysisResult[]>(STORAGE_KEYS.scamHistory, [])
  );

  useEffect(() => {
    writeStorage(STORAGE_KEYS.scamHistory, history.slice(0, 6));
  }, [history]);

  const handleAnalyze = async () => {
    const trimmed = textInput.trim();
    if (!trimmed) {
      setErrorMsg('Paste a message first.');
      return;
    }
    if (trimmed.length > MAX_MESSAGE_CHARS) {
      setErrorMsg(`Message cannot exceed ${MAX_MESSAGE_CHARS} characters.`);
      return;
    }

    setErrorMsg(null);
    setActiveFlagIdx(null);
    setIsAnalyzing(true);
    setResult(null);

    try {
      const analysis = await runScamXRay(trimmed, 'message');
      setResult(analysis);
      setHistory((prev) => [analysis, ...prev.filter((h) => h.id !== analysis.id)].slice(0, 6));
    } catch {
      setErrorMsg(
        'Could not analyze right now. Do not click any links until you have checked with the sender on an official number.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFocusFlag = (idx: number) => {
    setActiveFlagIdx(idx);
    const el = document.getElementById(`xray-quote-${idx}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => setActiveFlagIdx((cur) => (cur === idx ? null : cur)), 1900);
  };

  const handleShareWarning = async () => {
    if (!result) return;
    const summaryText = [
      `⚠️ CyberFirstAid Scam Alert (${getRiskLabel(result.level)})`,
      getRiskBadgeText(result.level),
      result.flags.length
        ? `Red flags:\n${result.flags.slice(0, 3).map((f) => `• "${f.label}" — ${f.detail}`).join('\n')}`
        : '',
      'Verify with official numbers. If money was lost, call 1930 immediately.',
    ]
      .filter(Boolean)
      .join('\n\n');

    if (navigator.share) {
      try {
        await navigator.share({ title: 'CyberFirstAid Scam Alert', text: summaryText });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }

    try {
      await navigator.clipboard.writeText(summaryText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = summaryText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setSharedToast(true);
    window.setTimeout(() => setSharedToast(false), 2400);
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title={t.sxTitle}
        subtitle={t.sxSub}
      />

      <main className="grid flex-1 grid-cols-1 items-start gap-5 px-4 pt-4 pb-10 md:px-6 md:pt-5 lg:grid-cols-12 lg:gap-6">
        {/* Left column */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#111827] sm:p-5">
            <div className="flex flex-wrap items-center gap-1.5">
              {SAMPLE_SCAM_MESSAGES.map((sample, idx) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setTextInput(sample.content.slice(0, MAX_MESSAGE_CHARS));
                    setErrorMsg(null);
                  }}
                  className={[
                    'rounded-full border px-3 py-1.5 text-[11px] font-bold transition active:scale-95',
                    idx === 0
                      ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800 dark:border-white dark:bg-white dark:text-slate-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10',
                  ].join(' ')}
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <textarea
              value={textInput}
              maxLength={MAX_MESSAGE_CHARS}
              onChange={(e) => {
                setTextInput(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              rows={6}
              placeholder={t.sxPlaceholder}
              className="mt-3 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0F17] dark:text-white dark:focus:border-sky-400"
            />

            <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span>Max {MAX_MESSAGE_CHARS.toLocaleString()} characters</span>
              <span className="font-mono tabular-nums">
                {textInput.length} / {MAX_MESSAGE_CHARS}
              </span>
            </div>

            <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11.5px] leading-snug text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
              <span>
                Remove OTPs and account numbers before pasting. This text is sent to Google Gemini.
              </span>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-800 dark:border-red-500/35 dark:bg-red-500/15 dark:text-red-200"
              >
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={handleAnalyze}
              className="mt-3.5 flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98] dark:bg-red-600 dark:hover:bg-red-500"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>{t.sxAnalyzing}</span>
                </>
              ) : (
                <>
                  <ScanSearch className="h-5 w-5" />
                  <span>{t.sxAnalyze}</span>
                </>
              )}
            </button>
          </section>

          {history.length > 0 && (
            <section className="hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#111827] lg:block">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Recent checks (on device)
                </h2>
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
                >
                  Clear
                </button>
              </div>
              <ul className="space-y-2">
                {history.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setResult(item);
                        setActiveFlagIdx(null);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {item.snippet}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                          {getRiskBadgeText(item.level)}
                        </p>
                      </div>
                      <span
                        className={[
                          'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                          item.level === 'high'
                            ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                            : item.level === 'suspicious'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                            : 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300',
                        ].join(' ')}
                      >
                        {getRiskLabel(item.level)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-6">
          {isAnalyzing && <ScamXRaySkeleton />}

          {result && !isAnalyzing && (
            <section
              aria-live="polite"
              className={[
                'rounded-3xl border bg-white p-4 shadow-sm dark:bg-[#111827] sm:p-5',
                result.level === 'high'
                  ? 'border-red-300 dark:border-red-500/45'
                  : result.level === 'suspicious'
                  ? 'border-amber-300 dark:border-amber-500/45'
                  : 'border-teal-300 dark:border-teal-500/40',
              ].join(' ')}
            >
              {result.source !== 'ai-scan' && (
                <div className="mb-3 flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  <div>
                    <span className="font-extrabold uppercase tracking-wide">Sample result</span>
                    <span className="ml-1.5">
                      — live AI scan is unavailable right now. Showing local pattern check instead.
                    </span>
                  </div>
                </div>
              )}

              <div
                className={[
                  'flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-sm font-extrabold',
                  result.level === 'high'
                    ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-200'
                    : result.level === 'suspicious'
                    ? 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200'
                    : 'border-teal-200 bg-teal-50 text-teal-950 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-200',
                ].join(' ')}
              >
                {result.level === 'high' ? (
                  <ShieldAlert className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                ) : result.level === 'suspicious' ? (
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
                ) : (
                  <ShieldCheck className="h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" />
                )}
                <span>{getRiskBadgeText(result.level)}</span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span>{result.verdict}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                  <Sparkles className="h-3 w-3" />
                  {result.source === 'ai-scan' ? 'Gemini AI scan' : 'Sample result'}
                </span>
              </div>

              {result.analyzedText && (
                <div className="mt-4">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Highlighted message
                  </h2>
                  <div className="mt-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-[13px] leading-relaxed text-slate-800 break-words dark:border-white/10 dark:bg-[#0B0F17] dark:text-slate-200">
                    {renderHighlightedMessage(result.analyzedText, result.flags, activeFlagIdx)}
                  </div>
                </div>
              )}

              <div className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Why this looks suspicious
                  </h2>
                  <span className="text-[10.5px] font-medium text-slate-400">
                    Tap to highlight
                  </span>
                </div>
                <ul className="mt-2 space-y-2">
                  {result.flags.map((flag, i) => (
                    <li key={`${flag.label}-${i}`}>
                      <button
                        type="button"
                        onClick={() => handleFocusFlag(i)}
                        className={[
                          'w-full rounded-2xl border p-3 text-left text-xs leading-relaxed transition active:scale-[0.99]',
                          flag.severity === 'critical'
                            ? 'border-red-200 bg-red-50/60 text-red-950 hover:border-red-400 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-100'
                            : flag.severity === 'warn'
                            ? 'border-amber-200 bg-amber-50/60 text-amber-950 hover:border-amber-400 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100'
                            : 'border-teal-200 bg-teal-50/60 text-teal-950 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-100',
                          activeFlagIdx === i ? 'ring-2 ring-red-500' : '',
                        ].join(' ')}
                      >
                        <p className="font-mono text-[12px] font-bold">“{flag.label}”</p>
                        <p className="mt-1 opacity-90">{flag.detail}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {result.summary && (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
                  <strong className="text-slate-900 dark:text-white">Next step:</strong>{' '}
                  {result.summary}
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleShareWarning}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-900 transition hover:bg-slate-100 active:scale-[0.98] dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                >
                  {sharedToast ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Alert copied to share</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-4 w-4" />
                      <span>Share alert card</span>
                    </>
                  )}
                </button>
                <Link
                  to="/golden-hour"
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 text-sm font-extrabold text-white transition hover:bg-red-700 active:scale-[0.98]"
                >
                  <Clock className="h-4 w-4" />
                  <span>Already paid? Golden Hour</span>
                </Link>
              </div>

              <p className="mt-3 text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
                No money lost yet? Report suspicious calls/SMS on{' '}
                <a
                  href="https://sancharsaathi.gov.in/sfc/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-slate-800 underline underline-offset-2 hover:text-slate-950 dark:text-sky-300"
                >
                  Chakshu (sancharsaathi.gov.in)
                </a>
                . AI can make mistakes. Verify using official numbers.
              </p>
            </section>
          )}

          {!result && !isAnalyzing && (
            <section className="hidden flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 p-10 text-center dark:border-white/15 dark:bg-white/5 lg:flex">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300">
                <ScanSearch className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                See the warning signs hidden in a message.
              </h2>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Paste a message or click <strong>Try a sample</strong> on the left to run Scam X-Ray.
              </p>
            </section>
          )}

          {history.length > 0 && (
            <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#111827] lg:hidden">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Recent checks (on device)
                </h2>
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
                >
                  Clear
                </button>
              </div>
              <ul className="space-y-2">
                {history.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setResult(item);
                        setActiveFlagIdx(null);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left dark:border-white/10 dark:bg-white/5"
                    >
                      <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                        {item.snippet}
                      </span>
                      <span
                        className={[
                          'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                          item.level === 'high'
                            ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                            : item.level === 'suspicious'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                            : 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300',
                        ].join(' ')}
                      >
                        {getRiskLabel(item.level)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
