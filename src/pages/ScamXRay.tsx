import { Fragment, type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  Info,
  Loader2,
  Lock,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { LoadingCard } from '../components/LoadingCard';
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

function renderHighlightedMessage(text: string, flags: ScamFlag[]): ReactNode {
  if (!text) return null;

  const ranges: { start: number; end: number; severity: ScamFlag['severity'] }[] = [];
  const lowerText = text.toLowerCase();

  for (const flag of flags) {
    if (flag.severity === 'safe') continue;
    const quote = flag.label?.trim();
    if (!quote || quote.length < 2) continue;

    // Try exact (case-insensitive) match first; masked quotes like [PHONE]/[OTP] won't match and are safely skipped
    const idx = lowerText.indexOf(quote.toLowerCase());
    if (idx !== -1) {
      const end = idx + quote.length;
      const overlaps = ranges.some((r) => idx < r.end && end > r.start);
      if (!overlaps) {
        ranges.push({ start: idx, end, severity: flag.severity });
      }
    }
  }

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
    nodes.push(
      <mark
        key={`m-${r.start}`}
        className={[
          'rounded px-1 py-0.5 font-semibold',
          r.severity === 'critical'
            ? 'bg-red-200/90 text-red-950'
            : 'bg-amber-200/90 text-amber-950',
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

export default function ScamXRay() {
  const [textInput, setTextInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analyzedText, setAnalyzedText] = useState('');
  const [result, setResult] = useState<ScamAnalysisResult | null>(null);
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
    setIsAnalyzing(true);
    setResult(null);
    setAnalyzedText(trimmed);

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

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Scam X-Ray"
        subtitle="See the warning signs hidden in a message."
      />

      <main className="grid flex-1 grid-cols-1 items-start gap-5 px-4 pt-4 pb-10 md:px-6 md:pt-5 lg:grid-cols-12 lg:gap-6">
        {/* Left column: Input + desktop history */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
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
                    'rounded-full border px-3 py-1.5 text-[11px] font-bold transition',
                    idx === 0
                      ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100',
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
                setTextInput(e.target.value.slice(0, MAX_MESSAGE_CHARS));
                if (errorMsg) setErrorMsg(null);
              }}
              rows={6}
              placeholder="Paste the suspicious SMS or email"
              className="mt-3 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
            <div className="mt-1 flex justify-end text-[11px] font-medium text-slate-400">
              {textInput.length}/{MAX_MESSAGE_CHARS}
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-slate-400">
              <span>Max {MAX_MESSAGE_CHARS.toLocaleString()} characters</span>
              <span className="font-mono tabular-nums">
                {textInput.length} / {MAX_MESSAGE_CHARS}
              </span>
            </div>

            <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11.5px] leading-snug text-slate-600">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span>
                Remove OTPs and account numbers before pasting. This text is sent to Google Gemini.
              </span>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-800"
              >
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={handleAnalyze}
              className="mt-3.5 flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Checking for warning signs…</span>
                </>
              ) : (
                <>
                  <ScanSearch className="h-5 w-5" />
                  <span>Analyze</span>
                </>
              )}
            </button>
          </section>

          {/* Recent history (desktop) */}
          {history.length > 0 && (
            <section className="hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xs lg:block">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Recent checks (on device)</h2>
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                >
                  Clear
                </button>
              </div>
              <ul className="space-y-2">
                {history.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setResult(item)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition hover:bg-slate-100"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-slate-900">{item.snippet}</p>
                        <p className="mt-0.5 text-[10.5px] text-slate-500">
                          {getRiskBadgeText(item.level)}
                        </p>
                      </div>
                      <span
                        className={[
                          'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                          item.level === 'high'
                            ? 'bg-red-100 text-red-700'
                            : item.level === 'suspicious'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-teal-100 text-teal-800',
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

        {/* Right column: Analysis result */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-6">
          {isAnalyzing && (
            <LoadingCard
              title="Checking for warning signs…"
              subtitle="Scanning message wording, links, and urgent requests."
            />
          )}

          {result && !isAnalyzing && (
            <section
              aria-live="polite"
              className={[
                'rounded-3xl border bg-white p-4 shadow-sm sm:p-5',
                result.level === 'high'
                  ? 'border-red-300'
                  : result.level === 'suspicious'
                  ? 'border-amber-300'
                  : 'border-teal-300',
              ].join(' ')}
            >
              {/* Clear Sample result banner when /api/scan failed or is unavailable */}
              {result.source !== 'ai-scan' && (
                <div className="mb-3 flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-950">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <div>
                    <span className="font-extrabold uppercase tracking-wide">Sample result</span>
                    <span className="ml-1.5">
                      — live AI scan is unavailable right now. Showing local pattern check instead.
                    </span>
                  </div>
                </div>
              )}

              {/* Risk badge */}
              <div
                className={[
                  'flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-sm font-extrabold',
                  result.level === 'high'
                    ? 'border-red-200 bg-red-50 text-red-900'
                    : result.level === 'suspicious'
                    ? 'border-amber-200 bg-amber-50 text-amber-950'
                    : 'border-teal-200 bg-teal-50 text-teal-950',
                ].join(' ')}
              >
                {result.level === 'high' ? (
                  <ShieldAlert className="h-5 w-5 shrink-0 text-red-600" />
                ) : result.level === 'suspicious' ? (
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700" />
                ) : (
                  <ShieldCheck className="h-5 w-5 shrink-0 text-teal-700" />
                )}
                <span>{getRiskBadgeText(result.level)}</span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
                <span>{result.verdict}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                  <Sparkles className="h-3 w-3" />
                  {result.source === 'ai-scan' ? 'Gemini AI scan' : 'Sample result'}
                </span>
              </div>

              {/* Inline highlighted message */}
              {result.analyzedText && (
                <div className="mt-4">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Highlighted message
                  </h2>
                  <div className="mt-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-[13px] leading-relaxed text-slate-800 break-words">
                    {renderHighlightedMessage(result.analyzedText, result.flags)}
                  </div>
                </div>
              )}

              {/* Findings list */}
              <div className="mt-4">
                <h2 className="text-sm font-bold text-slate-900">Why this looks suspicious</h2>
                <ul className="mt-2 space-y-2">
                  {result.flags.map((flag, i) => (
                    <li
                      key={`${flag.label}-${i}`}
                      className={[
                        'rounded-2xl border p-3 text-xs leading-relaxed',
                        flag.severity === 'critical'
                          ? 'border-red-200 bg-red-50/60 text-red-950'
                          : flag.severity === 'warn'
                          ? 'border-amber-200 bg-amber-50/60 text-amber-950'
                          : 'border-teal-200 bg-teal-50/60 text-teal-950',
                      ].join(' ')}
                    >
                      <p className="font-mono text-[12px] font-bold">“{flag.label}”</p>
                      <p className="mt-1 opacity-90">{flag.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>

              {result.summary && (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800">
                  <strong className="text-slate-900">Next step:</strong> {result.summary}
                </div>
              )}

              <Link
                to="/golden-hour"
                className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 text-sm font-extrabold text-white transition hover:bg-red-700 active:scale-[0.98]"
              >
                <Clock className="h-4 w-4" />
                <span>Already paid? Start Golden Hour</span>
              </Link>

              <p className="mt-3 text-center text-[11px] font-medium text-slate-500">
                AI can make mistakes. Verify using official numbers.
              </p>
            </section>
          )}

          {!result && !isAnalyzing && (
            <section className="hidden flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 p-10 text-center lg:flex">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <ScanSearch className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900">
                See the warning signs hidden in a message.
              </h2>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
                Paste a message or click <strong>Try a sample</strong> on the left to run Scam X-Ray.
              </p>
            </section>
          )}

          {/* Mobile recent history */}
          {history.length > 0 && (
            <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs lg:hidden">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Recent checks (on device)</h2>
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                >
                  Clear
                </button>
              </div>
              <ul className="space-y-2">
                {history.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setResult(item)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left"
                    >
                      <span className="truncate text-xs font-bold text-slate-900">
                        {item.snippet}
                      </span>
                      <span
                        className={[
                          'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                          item.level === 'high'
                            ? 'bg-red-100 text-red-700'
                            : item.level === 'suspicious'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-teal-100 text-teal-800',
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
