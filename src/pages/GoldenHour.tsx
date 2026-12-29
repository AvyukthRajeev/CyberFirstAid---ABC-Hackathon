import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Fingerprint,
  Image as ImageIcon,
  Info,
  Loader2,
  PhoneCall,
  Printer,
  Radar,
  RotateCcw,
  ScanText,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { LoadingCard } from '../components/LoadingCard';
import SlideCommit from '../components/SlideCommit';
import { findBankByName, INDIAN_BANKS } from '../data/banks';
import {
  createEmptyEvidence,
  createSampleEvidence,
  SAMPLE_SMS_DEBIT,
} from '../data/samples';
import { parseSmsMessage } from '../services/api';
import type {
  GoldenHourEvidence,
  GoldenHourState,
  UploadedScreenshot,
} from '../types/incident';
import { computeSha256Hex } from '../utils/hash';
import {
  build1930CallScript,
  buildEvidenceReportText,
} from '../utils/reportBuilder';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

const TOTAL_SECONDS = 60 * 60;

const LOCKDOWN_ITEMS = [
  {
    id: 'remote-apps',
    title: 'Remove remote access apps',
    detail: 'Uninstall AnyDesk, TeamViewer or any app the caller asked you to install.',
  },
  {
    id: 'passwords',
    title: 'Change important passwords',
    detail: 'Start with email, then banking.',
  },
  {
    id: 'upi-limit',
    title: 'Lower your UPI limit',
    detail: 'Do this in your banking or UPI app.',
  },
  {
    id: 'sim-swap',
    title: 'Check for SIM swap',
    detail: 'Sudden loss of network? Call your mobile operator.',
  },
  {
    id: 'two-step',
    title: 'Turn on 2-step verification',
    detail: 'For email and banking.',
  },
  {
    id: 'tell-someone',
    title: 'Tell someone you trust',
    detail: 'You do not have to handle this alone.',
  },
];

function createInitialState(): GoldenHourState {
  const existing = readStorage<GoldenHourState | null>(STORAGE_KEYS.goldenHour, null);
  if (existing && typeof existing.startedAt === 'number' && existing.evidence) {
    return existing;
  }
  return {
    startedAt: Date.now(),
    evidence: createSampleEvidence(),
    checklist: {},
    smsRaw: '',
    screenshot: null,
    caseSavedAt: null,
  };
}

function formatCountdown(secondsLeft: number): string {
  const clamped = Math.max(0, secondsLeft);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function GoldenHour() {
  const [state, setState] = useState<GoldenHourState>(createInitialState);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [confirmReset, setConfirmReset] = useState(false);

  // SMS parser state
  const [isParsingSms, setIsParsingSms] = useState(false);
  const [smsFeedback, setSmsFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Screenshot & real SHA-256 hashing state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSecuringEvidence, setIsSecuringEvidence] = useState(false);
  const [shotError, setShotError] = useState<string | null>(null);

  // Copy states
  const [copiedTarget, setCopiedTarget] = useState<'summary' | 'hash' | 'report' | null>(null);

  // Persist to localStorage so timer, details, evidence metadata, and checklist survive refresh
  useEffect(() => {
    const saved = writeStorage(STORAGE_KEYS.goldenHour, state);
    if (!saved && state.screenshot?.dataUrl) {
      writeStorage(STORAGE_KEYS.goldenHour, {
        ...state,
        screenshot: { ...state.screenshot, dataUrl: null },
      });
    }
  }, [state]);

  // 1-second tick derived from persisted startedAt epoch
  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const elapsedSec = Math.max(0, Math.floor((nowMs - state.startedAt) / 1000));
  const secondsLeft = Math.max(0, TOTAL_SECONDS - elapsedSec);
  const isExpired = secondsLeft === 0;
  const progressPct = Math.max(0, Math.min(100, (secondsLeft / TOTAL_SECONDS) * 100));

  const urgencyTone: 'calm' | 'amber' | 'red' = isExpired
    ? 'amber'
    : secondsLeft <= 15 * 60
    ? 'red'
    : secondsLeft <= 30 * 60
    ? 'amber'
    : 'calm';

  const selectedBank = useMemo(
    () => findBankByName(state.evidence.bank),
    [state.evidence.bank]
  );

  const callSummary = useMemo(
    () => build1930CallScript(state.evidence),
    [state.evidence]
  );

  const doneCount = LOCKDOWN_ITEMS.filter((item) => state.checklist[item.id]).length;
  const progressMessage =
    doneCount === 0
      ? 'Start with the first one.'
      : doneCount < LOCKDOWN_ITEMS.length
      ? 'Good. Keep going.'
      : 'Lockdown complete. Keep your complaint number safe and follow up with your bank.';

  const utrDigits = state.evidence.utr.replace(/\D/g, '').length;
  const isUtrValidFormat =
    state.evidence.utr.trim().length === 0 ||
    utrDigits === 12 ||
    state.evidence.utr.trim().length >= 10;

  const updateEvidence = (patch: Partial<GoldenHourEvidence>) => {
    setState((prev) => ({
      ...prev,
      evidence: {
        ...prev.evidence,
        ...patch,
      },
    }));
  };

  const handleRestartTimer = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3500);
      return;
    }
    setState((prev) => ({ ...prev, startedAt: Date.now() }));
    setNowMs(Date.now());
    setConfirmReset(false);
  };

  const handleToggleChecklist = (id: string) => {
    setState((prev) => ({
      ...prev,
      checklist: {
        ...prev.checklist,
        [id]: !prev.checklist[id],
      },
    }));
  };

  const handleParseSms = async () => {
    const trimmed = state.smsRaw.trim();
    if (!trimmed) {
      setSmsFeedback({
        type: 'error',
        message: 'Could not read this message. Type the details instead.',
      });
      return;
    }

    setIsParsingSms(true);
    setSmsFeedback(null);
    try {
      const parsed = await parseSmsMessage(trimmed);
      if (parsed.matchedFields.length === 0) {
        setSmsFeedback({
          type: 'error',
          message: 'Could not read this message. Type the details instead.',
        });
        return;
      }

      setState((prev) => ({
        ...prev,
        evidence: {
          ...prev.evidence,
          amount: parsed.amount ?? prev.evidence.amount,
          utr: parsed.utr ?? prev.evidence.utr,
          beneficiaryUpi: parsed.beneficiaryUpi ?? prev.evidence.beneficiaryUpi,
          bank: parsed.bank ?? prev.evidence.bank,
          dateTime: parsed.dateTime ?? prev.evidence.dateTime,
          paymentApp: parsed.paymentApp ?? prev.evidence.paymentApp,
          isSampleData: false,
        },
      }));

      setSmsFeedback({
        type: 'success',
        message: 'Details filled. Please check them.',
      });
    } finally {
      setIsParsingSms(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setShotError(null);
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setShotError('Please select an image file (PNG, JPG, or WebP screenshot).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setShotError('Image is larger than 10 MB. Please choose a smaller screenshot.');
      return;
    }

    setIsSecuringEvidence(true);
    try {
      const [sha256Hash, rawUrl] = await Promise.all([
        computeSha256Hex(file),
        new Promise<string | null>((resolve) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve(typeof reader.result === 'string' ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        }),
      ]);

      const uploaded: UploadedScreenshot = {
        name: file.name,
        sizeBytes: file.size,
        type: file.type,
        dataUrl: rawUrl,
        uploadedAt: Date.now(),
        sha256Hash,
      };

      setState((prev) => ({
        ...prev,
        screenshot: uploaded,
      }));
    } catch {
      setShotError('Could not read that image. Please try another screenshot.');
    } finally {
      setIsSecuringEvidence(false);
    }
  };

  const handleCopyText = async (
    text: string,
    target: 'summary' | 'hash' | 'report'
  ) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedTarget(target);
    window.setTimeout(() => setCopiedTarget(null), 2200);
  };

  const handleDownloadTxt = () => {
    const content = buildEvidenceReportText(state.evidence, state.screenshot);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CyberFirstAid-Report-${state.evidence.utr || 'draft'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - progressPct / 100);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Golden Hour Protocol"
        subtitle="Stay calm. Do these steps one by one."
        right={
          <span
            className={[
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-bold tabular-nums',
              urgencyTone === 'red'
                ? 'bg-red-100 text-red-700'
                : urgencyTone === 'amber'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-slate-900 text-white',
            ].join(' ')}
          >
            <Clock className="h-3 w-3" />
            {formatCountdown(secondsLeft)}
          </span>
        }
      />

      <main className="grid flex-1 grid-cols-1 items-start gap-5 px-4 pt-4 pb-10 md:px-6 md:pt-5 lg:grid-cols-12 lg:gap-6">
        {/* LEFT STICKY RAIL: Timer + Report Now + Info Note */}
        <div className="flex flex-col gap-5 lg:sticky lg:top-24 lg:col-span-5">
          {/* Countdown card */}
          <section
            aria-label="Golden Hour countdown timer"
            className={[
              'overflow-hidden rounded-3xl border bg-white p-5 shadow-sm transition-colors',
              urgencyTone === 'red'
                ? 'border-red-300'
                : urgencyTone === 'amber'
                ? 'border-amber-300'
                : 'border-slate-200',
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={[
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide',
                  urgencyTone === 'red'
                    ? 'bg-red-100 text-red-700'
                    : urgencyTone === 'amber'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-slate-100 text-slate-800',
                ].join(' ')}
              >
                <span
                  className={[
                    'h-2 w-2 rounded-full',
                    urgencyTone === 'red'
                      ? 'bg-red-600 animate-pulse-soft'
                      : urgencyTone === 'amber'
                      ? 'bg-amber-600'
                      : 'bg-slate-700',
                  ].join(' ')}
                />
                {isExpired ? '00:00 reached' : 'Golden Hour timer'}
              </span>

              <button
                type="button"
                onClick={handleRestartTimer}
                className="no-print inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{confirmReset ? 'Tap to confirm' : 'Reset 60:00'}</span>
              </button>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div className="relative flex h-[126px] w-[126px] shrink-0 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                  <circle
                    cx="64"
                    cy="64"
                    r={ringRadius}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="10"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r={ringRadius}
                    fill="none"
                    stroke={
                      urgencyTone === 'red'
                        ? '#DC2626'
                        : urgencyTone === 'amber'
                        ? '#D97706'
                        : '#0F172A'
                    }
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-[stroke-dashoffset,stroke] duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    className={[
                      'font-mono text-[28px] font-extrabold tracking-tight tabular-nums leading-none',
                      urgencyTone === 'red'
                        ? 'text-red-700'
                        : urgencyTone === 'amber'
                        ? 'text-amber-700'
                        : 'text-slate-900',
                    ].join(' ')}
                  >
                    {formatCountdown(secondsLeft)}
                  </span>
                  <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    of 60:00
                  </span>
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold leading-snug text-slate-900">
                  {isExpired
                    ? 'Keep going. It is still worth reporting.'
                    : 'Act fast. The sooner you report, the better the chance of freezing the money.'}
                </p>
                <p className="mt-1.5 text-xs font-medium text-slate-500">
                  Stay calm. Do these steps one by one.
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <p>
                For payments from 1 January 2027: report to both your bank and 1930 within 5 days.
                It can affect your refund rights.
              </p>
            </div>

            <div className="no-print mt-4 flex flex-col items-center gap-2">
              <SlideCommit
                label="Slide to call 1930"
                doneLabel="Calling 1930…"
                errorLabel="Could not dial"
                trackColor="#dc2626"
                handleColor="#ffffff"
                successColor="#15803d"
                dangerColor="#991b1b"
                width={310}
                height={58}
                radius={29}
                holdMs={1800}
                icon={<PhoneCall className="h-5 w-5 text-red-600" strokeWidth={2.4} />}
                onConfirm={() => {
                  window.location.href = 'tel:1930';
                }}
              />
              <span className="text-[11px] font-semibold text-slate-500">
                National Cyber Crime Helpline · Free 24×7
              </span>
            </div>
          </section>

          {/* Section 4: Lockdown Checklist (desktop left rail) */}
          <section className="hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xs lg:block">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">4. Lock everything down</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold tabular-nums text-slate-800">
                {doneCount} of {LOCKDOWN_ITEMS.length} done
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-700 transition-all duration-300"
                style={{ width: `${(doneCount / LOCKDOWN_ITEMS.length) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-xs font-medium text-slate-600">{progressMessage}</p>

            <ul className="mt-3 space-y-2">
              {LOCKDOWN_ITEMS.map((item) => {
                const checked = Boolean(state.checklist[item.id]);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleToggleChecklist(item.id)}
                      className={[
                        'flex w-full items-start gap-2.5 rounded-2xl border p-3 text-left transition active:scale-[0.99]',
                        checked
                          ? 'border-teal-200 bg-teal-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition',
                          checked
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-slate-300 bg-white',
                        ].join(' ')}
                      >
                        {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={[
                            'text-xs font-bold',
                            checked ? 'text-teal-900 line-through decoration-teal-600/50' : 'text-slate-900',
                          ].join(' ')}
                        >
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                          {item.detail}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* RIGHT WORKSPACE: Sections 1, 2, 3 (+ mobile Section 4) */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* Section 1: What was paid? */}
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">1. What was paid?</h2>
              <div className="no-print flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateEvidence(createSampleEvidence())}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                >
                  Load sample
                </button>
                <button
                  type="button"
                  onClick={() => updateEvidence(createEmptyEvidence())}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Paste from SMS (optional) */}
            <div className="no-print mt-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="gh-sms"
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-800"
                >
                  <Sparkles className="h-3.5 w-3.5 text-slate-600" />
                  <span>Paste from SMS (optional)</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) => ({ ...prev, smsRaw: SAMPLE_SMS_DEBIT }));
                    setSmsFeedback(null);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                >
                  Try sample SMS
                </button>
              </div>
              <textarea
                id="gh-sms"
                value={state.smsRaw}
                onChange={(e) => setState((prev) => ({ ...prev, smsRaw: e.target.value }))}
                rows={3}
                placeholder="Paste the debit message here"
                className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
              <button
                type="button"
                disabled={isParsingSms}
                onClick={handleParseSms}
                className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60 active:scale-[0.98]"
              >
                {isParsingSms ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Reading message…</span>
                  </>
                ) : (
                  <>
                    <ScanText className="h-4 w-4" />
                    <span>Fill details</span>
                  </>
                )}
              </button>
              {smsFeedback && (
                <p
                  role="status"
                  className={[
                    'mt-2 rounded-xl px-3 py-2 text-xs font-semibold',
                    smsFeedback.type === 'success'
                      ? 'bg-teal-50 text-teal-900 border border-teal-200'
                      : 'bg-red-50 text-red-900 border border-red-200',
                  ].join(' ')}
                >
                  {smsFeedback.message}
                </p>
              )}
            </div>

            {state.evidence.isSampleData && (
              <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-950">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <p className="leading-snug">
                  <strong>SAMPLE DATA (fake):</strong> Replace these example details with your real
                  transaction before reporting.
                </p>
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="gh-amount"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
                >
                  Amount (₹)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-base font-bold text-slate-500">
                    ₹
                  </span>
                  <input
                    id="gh-amount"
                    type="text"
                    inputMode="decimal"
                    value={state.evidence.amount}
                    onChange={(e) =>
                      updateEvidence({ amount: e.target.value, isSampleData: false })
                    }
                    placeholder="24999"
                    className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-8 font-mono text-base font-semibold tabular-nums text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="gh-utr"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
                >
                  UTR / Transaction ID
                </label>
                <input
                  id="gh-utr"
                  type="text"
                  inputMode="numeric"
                  value={state.evidence.utr}
                  onChange={(e) => updateEvidence({ utr: e.target.value, isSampleData: false })}
                  placeholder="636412345678"
                  className={[
                    'min-h-[50px] w-full rounded-xl border bg-slate-50 px-3.5 font-mono text-base font-semibold tracking-wide text-slate-900 focus:bg-white focus:outline-none',
                    isUtrValidFormat
                      ? 'border-slate-200 focus:border-slate-900'
                      : 'border-amber-400 focus:border-amber-600',
                  ].join(' ')}
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  12-digit number in your UPI app or bank SMS
                </p>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="gh-upi"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
                >
                  Paid to (UPI ID)
                </label>
                <input
                  id="gh-upi"
                  type="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={state.evidence.beneficiaryUpi}
                  onChange={(e) =>
                    updateEvidence({ beneficiaryUpi: e.target.value, isSampleData: false })
                  }
                  placeholder="kycverify.desk@fakebank"
                  className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="gh-bank"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
                >
                  Your bank
                </label>
                <select
                  id="gh-bank"
                  value={state.evidence.bank}
                  onChange={(e) => updateEvidence({ bank: e.target.value, isSampleData: false })}
                  className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                >
                  <option value="">Select your bank…</option>
                  {INDIAN_BANKS.map((bank) => (
                    <option key={bank.name} value={bank.name}>
                      {bank.name}
                    </option>
                  ))}
                  <option value="Other Bank">Other Bank</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="gh-datetime"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
                >
                  Date and time
                </label>
                <input
                  id="gh-datetime"
                  type="datetime-local"
                  value={state.evidence.dateTime}
                  onChange={(e) =>
                    updateEvidence({ dateTime: e.target.value, isSampleData: false })
                  }
                  className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Save your proof (Real SHA-256 fingerprint) */}
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">
              <Camera className="h-4.5 w-4.5 text-slate-700" />
              <span>2. Save your proof</span>
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Upload the payment screenshot or scam chat.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {isSecuringEvidence ? (
              <div className="mt-3">
                <LoadingCard
                  title="Securing your evidence…"
                  subtitle="Computing SHA-256 digital fingerprint on your device."
                />
              </div>
            ) : !state.screenshot ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="no-print mt-3 flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-slate-500 hover:bg-slate-100 active:scale-[0.99]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs">
                  <Upload className="h-5 w-5" />
                </div>
                <span className="text-sm font-bold text-slate-900">Upload screenshot</span>
                <span className="text-xs text-slate-500">PNG, JPG, or WebP · Stays on device</span>
              </button>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  {state.screenshot.dataUrl ? (
                    <img
                      src={state.screenshot.dataUrl}
                      alt="Uploaded evidence preview"
                      className="max-h-60 w-full object-contain bg-slate-900/5"
                    />
                  ) : (
                    <div className="flex items-center gap-3 p-4 text-slate-600">
                      <ImageIcon className="h-6 w-6 shrink-0" />
                      <span className="text-xs">
                        Evidence attached (preview omitted after refresh to save browser storage).
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Evidence secured</span>
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {state.screenshot.name} ·{' '}
                        {Math.max(1, Math.round(state.screenshot.sizeBytes / 1024))} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setState((prev) => ({ ...prev, screenshot: null }));
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="no-print inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      aria-label="Remove screenshot"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {state.screenshot.sha256Hash && (
                  <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-950">
                        <Fingerprint className="h-4 w-4 text-teal-700" />
                        <span>Digital fingerprint (SHA-256)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(state.screenshot!.sha256Hash!, 'hash')
                        }
                        className="rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-[11px] font-bold text-teal-900 hover:bg-teal-50"
                      >
                        {copiedTarget === 'hash' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="mt-1.5 break-all rounded-lg bg-white px-2.5 py-2 font-mono text-[11px] font-medium text-slate-800 border border-teal-100">
                      {state.screenshot.sha256Hash}
                    </p>
                    <p className="mt-1.5 text-[11px] text-teal-900/90">
                      If the file changes, this code changes.
                    </p>
                  </div>
                )}
              </div>
            )}

            {shotError && (
              <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {shotError}
              </p>
            )}

            <p className="mt-3 text-xs font-medium text-slate-600">
              Do not delete the chat, SMS or call log.
            </p>
          </section>

          {/* Section 3: Report now */}
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">
              <PhoneCall className="h-4.5 w-4.5 text-red-600" />
              <span>3. Report now</span>
            </h2>

            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>
                Never share your OTP or UPI PIN, even with someone who says they are helping.
              </p>
            </div>

            {/* Read this out on the call */}
            <div className="mt-4">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <FileText className="h-4 w-4 text-slate-600" />
                <span>Read this out on the call</span>
              </h3>
              <blockquote className="mt-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-[13.5px] leading-relaxed text-slate-900">
                “{callSummary}”
              </blockquote>

              <div className="no-print mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleCopyText(callSummary, 'summary')}
                  className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-sm font-bold text-white transition hover:bg-slate-800 active:scale-[0.98]"
                >
                  {copiedTarget === 'summary' ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="h-4 w-4" />
                      <span>Copy summary</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 hover:bg-slate-100"
                >
                  <Download className="h-4 w-4" />
                  <span>Download .txt</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 hover:bg-slate-100"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print / PDF</span>
                </button>
              </div>
            </div>

            {/* Bank fraud line */}
            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Call your bank’s fraud line</h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Ask them to block UPI, raise a fraud complaint and give you a complaint number.
                  </p>
                </div>
                {selectedBank && !selectedBank.isAppOnly && (
                  <a
                    href={`tel:${selectedBank.fraudHelpline}`}
                    className="no-print inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>
                      {selectedBank.shortName}: {selectedBank.displayHelpline}
                    </span>
                  </a>
                )}
              </div>

              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10.5px] uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-bold">Bank</th>
                      <th className="px-3 py-2 font-bold">Fraud Line</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {INDIAN_BANKS.map((bank) => (
                      <tr
                        key={bank.name}
                        className={selectedBank?.name === bank.name ? 'bg-amber-50/60' : ''}
                      >
                        <td className="px-3 py-2 font-bold text-slate-900">{bank.name}</td>
                        <td className="px-3 py-2 font-mono text-slate-700">
                          {bank.isAppOnly ? (
                            <span className="font-sans text-[11px]">{bank.displayHelpline}</span>
                          ) : (
                            <a
                              href={`tel:${bank.fraudHelpline}`}
                              className="font-bold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900"
                            >
                              {bank.displayHelpline}
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Bank not listed? Use the number on the back of your card.
              </p>
            </div>

            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="no-print mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-900 transition hover:bg-slate-50 active:scale-[0.98]"
            >
              <span>Also file at cybercrime.gov.in</span>
              <ExternalLink className="h-4 w-4 text-slate-500" />
            </a>
          </section>

          {/* Section 4: Lockdown checklist (mobile placement) */}
          <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs lg:hidden">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">4. Lock everything down</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold tabular-nums text-slate-800">
                {doneCount} of {LOCKDOWN_ITEMS.length} done
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-700 transition-all duration-300"
                style={{ width: `${(doneCount / LOCKDOWN_ITEMS.length) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-xs font-medium text-slate-600">{progressMessage}</p>

            <ul className="mt-3 space-y-2">
              {LOCKDOWN_ITEMS.map((item) => {
                const checked = Boolean(state.checklist[item.id]);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleToggleChecklist(item.id)}
                      className={[
                        'flex w-full items-start gap-2.5 rounded-2xl border p-3 text-left transition active:scale-[0.99]',
                        checked
                          ? 'border-teal-200 bg-teal-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition',
                          checked
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-slate-300 bg-white',
                        ].join(' ')}
                      >
                        {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={[
                            'text-xs font-bold',
                            checked ? 'text-teal-900 line-through decoration-teal-600/50' : 'text-slate-900',
                          ].join(' ')}
                        >
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                          {item.detail}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <Link
            to="/blast-radius"
            className="no-print flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-800 shadow-xs transition hover:bg-slate-50 active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <Radar className="h-5 w-5 text-slate-600" />
              <div>
                <p className="text-sm font-bold">What’s on your phone?</p>
                <p className="text-xs text-slate-500">
                  Select what you use. We will tell you what to lock first.
                </p>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
          </Link>
        </div>
      </main>
    </div>
  );
}
