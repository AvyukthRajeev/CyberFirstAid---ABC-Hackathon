import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Link2,
  Loader2,
  MessageSquareWarning,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { LoadingCard } from '../components/LoadingCard';
import { SAMPLE_SCAM_MESSAGES } from '../data/samples';
import { runScamXRay } from '../services/api';
import type { ScamAnalysisResult } from '../types/incident';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

type ScanTab = 'message' | 'url' | 'screenshot';

export default function ScamXRay() {
  const [tab, setTab] = useState<ScanTab>('message');
  const [textInput, setTextInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [shotName, setShotName] = useState<string | null>(null);
  const [shotPreview, setShotPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState('Checking urgency & fear cues...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ScamAnalysisResult | null>(null);
  const [history, setHistory] = useState<ScamAnalysisResult[]>(() =>
    readStorage<ScamAnalysisResult[]>(STORAGE_KEYS.scamHistory, [])
  );

  useEffect(() => {
    writeStorage(STORAGE_KEYS.scamHistory, history.slice(0, 6));
  }, [history]);

  const handleAnalyze = async () => {
    setErrorMsg(null);
    let payload = '';

    if (tab === 'message') payload = textInput.trim();
    if (tab === 'url') payload = urlInput.trim();
    if (tab === 'screenshot') {
      if (!shotName) {
        setErrorMsg('Upload a message screenshot first, or switch to Paste Text.');
        return;
      }
      // Demo fallback text representing a typical scam screenshot until OCR backend connects
      payload = `Screenshot "${shotName}": URGENT KYC expires today. Update at http://sbi-kyc-verify-now.xyz and share OTP immediately.`;
    }

    if (!payload) {
      setErrorMsg(
        tab === 'url'
          ? 'Paste a suspicious link first (e.g. http://sbi-kyc-verify-now.xyz).'
          : 'Paste a suspicious SMS or WhatsApp message first.'
      );
      return;
    }

    setIsAnalyzing(true);
    setResult(null);
    setAnalysisStage('Checking urgency & OTP/PIN cues...');
    const t1 = window.setTimeout(() => setAnalysisStage('Inspecting links & phone numbers...'), 320);
    const t2 = window.setTimeout(() => setAnalysisStage('Building risk summary...'), 650);

    try {
      const analysis = await runScamXRay(payload, tab);
      setResult(analysis);
      setHistory((prev) => [analysis, ...prev.filter((h) => h.id !== analysis.id)].slice(0, 6));
    } finally {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      setIsAnalyzing(false);
    }
  };

  const handleScreenshotPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setShotName(file.name);
    const reader = new FileReader();
    reader.onload = () => setShotPreview(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="Scam X-Ray" subtitle="Check messages & links" />

      <main className="grid flex-1 grid-cols-1 items-start gap-5 px-4 pt-4 pb-10 md:px-6 md:pt-5 lg:grid-cols-12 lg:gap-6">
        {/* Left column: Input + desktop history */}
        <div className="flex flex-col gap-4 lg:col-span-6">
        {/* Intro card */}
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-sm font-bold text-slate-900">
            Not sure if a message is real? Check it before you tap or reply.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Runs an instant local rule check now. Deeper AI analysis connects automatically once the
            backend API is live.
          </p>

          {/* Input mode tabs */}
          <div className="mt-3.5 grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
            {(
              [
                { id: 'message', label: 'Message', icon: MessageSquareWarning },
                { id: 'url', label: 'Link', icon: Link2 },
                { id: 'screenshot', label: 'Screenshot', icon: Camera },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  setErrorMsg(null);
                }}
                className={[
                  'flex min-h-[44px] items-center justify-center gap-1 rounded-xl text-xs font-bold transition',
                  tab === id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900',
                ].join(' ')}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Input body */}
          {tab === 'message' && (
            <div className="mt-3.5">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {SAMPLE_SCAM_MESSAGES.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setTextInput(sample.content);
                      setErrorMsg(null);
                    }}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                rows={5}
                placeholder="Paste the suspicious SMS, WhatsApp text, or email here..."
                className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {tab === 'url' && (
            <div className="mt-3.5">
              <label
                htmlFor="xray-url"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600"
              >
                Suspicious URL (do not open it)
              </label>
              <input
                id="xray-url"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="http://sbi-kyc-verify-now.xyz/login"
                className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-xs font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setUrlInput('http://sbi-kyc-verify-now.xyz/login')}
                className="mt-2 text-[11px] font-bold text-slate-600 underline underline-offset-2"
              >
                Try sample phishing link
              </button>
            </div>
          )}

          {tab === 'screenshot' && (
            <div className="mt-3.5">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleScreenshotPick}
                className="hidden"
              />
              {!shotName ? (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition hover:border-slate-500"
                >
                  <Upload className="h-6 w-6 text-slate-600" />
                  <span className="text-sm font-bold text-slate-900">Upload chat/SMS screenshot</span>
                  <span className="text-[11px] text-slate-500">
                    Demo preview — real image OCR runs when backend is live
                  </span>
                </button>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  {shotPreview && (
                    <img
                      src={shotPreview}
                      alt="Uploaded message screenshot"
                      className="max-h-48 w-full object-contain"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2">
                    <span className="truncate text-xs font-bold text-slate-800">{shotName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setShotName(null);
                        setShotPreview(null);
                      }}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <p className="mt-2.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {errorMsg}
            </p>
          )}

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={handleAnalyze}
            className="mt-3.5 flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60 active:scale-[0.98]"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Scanning...</span>
              </>
            ) : (
              <>
                <ScanSearch className="h-5 w-5" />
                <span>Analyze for Scam Signals</span>
              </>
            )}
          </button>
        </section>

        {/* Recent local scan history on desktop (below input) */}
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
                      <p className="mt-0.5 text-[10.5px] text-slate-500">{item.verdict}</p>
                    </div>
                    <span
                      className={[
                        'shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums',
                        item.level === 'high'
                          ? 'bg-red-100 text-red-700'
                          : item.level === 'suspicious'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-teal-100 text-teal-800',
                      ].join(' ')}
                    >
                      {item.score}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        </div>

        {/* Right column: Live Analysis Verdict */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-6">
        {/* Loading state */}
        {isAnalyzing && (
          <LoadingCard title="Running Scam X-Ray..." subtitle={analysisStage} />
        )}

        {/* Analysis result */}
        {result && !isAnalyzing && (
          <section
            aria-live="polite"
            className={[
              'rounded-3xl border bg-white p-4 shadow-sm',
              result.level === 'high'
                ? 'border-red-300'
                : result.level === 'suspicious'
                ? 'border-amber-300'
                : 'border-teal-300',
            ].join(' ')}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div
                  className={[
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
                    result.level === 'high'
                      ? 'bg-red-100 text-red-700'
                      : result.level === 'suspicious'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-teal-100 text-teal-800',
                  ].join(' ')}
                >
                  {result.level === 'high' ? (
                    <ShieldAlert className="h-6 w-6" />
                  ) : result.level === 'suspicious' ? (
                    <AlertTriangle className="h-6 w-6" />
                  ) : (
                    <ShieldCheck className="h-6 w-6" />
                  )}
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">{result.verdict}</h2>
                  <p className="mt-0.5 text-xs text-slate-600">{result.summary}</p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <span
                  className={[
                    'font-mono text-2xl font-extrabold tabular-nums',
                    result.level === 'high'
                      ? 'text-red-700'
                      : result.level === 'suspicious'
                      ? 'text-amber-700'
                      : 'text-teal-700',
                  ].join(' ')}
                >
                  {result.score}
                </span>
                <p className="text-[10px] font-bold uppercase text-slate-400">risk /100</p>
              </div>
            </div>

            {/* Meter bar */}
            <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={[
                  'h-full rounded-full transition-all duration-500',
                  result.level === 'high'
                    ? 'bg-red-600'
                    : result.level === 'suspicious'
                    ? 'bg-amber-500'
                    : 'bg-teal-600',
                ].join(' ')}
                style={{ width: `${result.score}%` }}
              />
            </div>

            {result.source === 'demo-ocr' && (
              <p className="mt-2.5 rounded-xl bg-slate-100 px-3 py-1.5 text-[11px] text-slate-600">
                Demo preview: screenshot text used placeholder OCR until the backend connects.
              </p>
            )}

            {/* Signals list */}
            <div className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Signals detected
              </h3>
              <ul className="mt-2 space-y-2">
                {result.flags.map((flag) => (
                  <li
                    key={flag.label}
                    className={[
                      'flex items-start gap-2.5 rounded-2xl border p-3 text-xs',
                      flag.severity === 'critical'
                        ? 'border-red-200 bg-red-50/70 text-red-950'
                        : flag.severity === 'warn'
                        ? 'border-amber-200 bg-amber-50/70 text-amber-950'
                        : 'border-teal-200 bg-teal-50/70 text-teal-950',
                    ].join(' ')}
                  >
                    {flag.severity === 'safe' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                    ) : (
                      <AlertTriangle
                        className={[
                          'mt-0.5 h-4 w-4 shrink-0',
                          flag.severity === 'critical' ? 'text-red-600' : 'text-amber-700',
                        ].join(' ')}
                      />
                    )}
                    <div>
                      <p className="font-bold">{flag.label}</p>
                      <p className="mt-0.5 leading-snug opacity-90">{flag.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* What to do next */}
            <div className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                What to do next
              </h3>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-slate-700">
                {result.nextSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

            {result.level !== 'low' && (
              <Link
                to="/golden-hour"
                className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 text-sm font-extrabold text-white transition hover:bg-red-700"
              >
                <Clock className="h-4 w-4" />
                <span>I already paid them → Start Golden Hour</span>
              </Link>
            )}
          </section>
        )}

        {/* Calm desktop placeholder before first scan */}
        {!result && !isAnalyzing && (
          <section className="hidden flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 p-10 text-center lg:flex">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <ScanSearch className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">Ready to inspect</h2>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
              Paste a suspicious SMS, link, or pick one of the sample chips on the left to see the
              risk score, red flags, and exact next steps.
            </p>
          </section>
        )}

        {/* Recent local scan history (mobile placement) */}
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
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition hover:bg-slate-100"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900">{item.snippet}</p>
                      <p className="mt-0.5 text-[10.5px] text-slate-500">{item.verdict}</p>
                    </div>
                    <span
                      className={[
                        'shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums',
                        item.level === 'high'
                          ? 'bg-red-100 text-red-700'
                          : item.level === 'suspicious'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-teal-100 text-teal-800',
                      ].join(' ')}
                    >
                      {item.score}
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
