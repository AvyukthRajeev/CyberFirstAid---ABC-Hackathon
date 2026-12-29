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
  Image as ImageIcon,
  Info,
  Loader2,
  PhoneCall,
  Printer,
  Radar,
  RotateCcw,
  ScanText,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { LoadingCard } from '../components/LoadingCard';
import { findBankByName, INDIAN_BANKS } from '../data/banks';
import {
  createEmptyEvidence,
  createSampleEvidence,
  PAYMENT_APPS,
  SAMPLE_SMS_DEBIT,
} from '../data/samples';
import {
  parseSmsMessage,
  simulateScreenshotOcr,
  submitGoldenHourCaseDraft,
} from '../services/api';
import type {
  GoldenHourEvidence,
  GoldenHourState,
  PaymentApp,
  UploadedScreenshot,
} from '../types/incident';
import {
  build1930CallScript,
  buildEvidenceReportText,
  formatCurrencyInr,
} from '../utils/reportBuilder';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

const TOTAL_SECONDS = 60 * 60;

const RECOVERY_STEPS = [
  {
    id: 'call-1930',
    title: 'Call 1930 immediately',
    detail: 'Report the unauthorized transfer to trigger beneficiary account freeze.',
  },
  {
    id: 'call-bank',
    title: 'Alert your bank fraud desk',
    detail: 'Request a debit freeze on UPI/net banking & note the complaint number.',
  },
  {
    id: 'portal-file',
    title: 'Register on cybercrime.gov.in',
    detail: 'Submit your UTR, UPI ID, and screenshot within the same hour.',
  },
  {
    id: 'preserve-evidence',
    title: 'Save screenshots & call logs',
    detail: 'Do not delete the SMS, WhatsApp chat, or scammer UPI profile.',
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

  // SMS parsing states
  const [isParsingSms, setIsParsingSms] = useState(false);
  const [smsFeedback, setSmsFeedback] = useState<{
    type: 'success' | 'partial' | 'error';
    message: string;
    matched?: string[];
    missing?: string[];
  } | null>(null);

  // Screenshot OCR states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isScanningShot, setIsScanningShot] = useState(false);
  const [shotError, setShotError] = useState<string | null>(null);

  // Report & Save states
  const [copiedTarget, setCopiedTarget] = useState<'script' | 'report' | null>(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [draftRefId, setDraftRefId] = useState<string | null>(null);

  // Persist every change to localStorage (timer + form + checklist survive refresh!)
  useEffect(() => {
    const saved = writeStorage(STORAGE_KEYS.goldenHour, state);
    if (!saved && state.screenshot?.dataUrl) {
      // Fallback: strip large base64 image if quota exceeded, keeping metadata
      writeStorage(STORAGE_KEYS.goldenHour, {
        ...state,
        screenshot: { ...state.screenshot, dataUrl: null },
      });
    }
  }, [state]);

  // Live 1-second tick derived from persisted startedAt epoch
  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const elapsedSec = Math.max(0, Math.floor((nowMs - state.startedAt) / 1000));
  const secondsLeft = Math.max(0, TOTAL_SECONDS - elapsedSec);
  const isExpired = secondsLeft === 0;
  const progressPct = Math.max(0, Math.min(100, (secondsLeft / TOTAL_SECONDS) * 100));

  // Calm color escalation: slate/navy (>30m), amber (15-30m), red (<15m)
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

  const callScript = useMemo(
    () => build1930CallScript(state.evidence),
    [state.evidence]
  );

  const completedSteps = RECOVERY_STEPS.filter((s) => state.checklist[s.id]).length;
  const utrDigits = state.evidence.utr.replace(/\D/g, '').length;
  const isUtrValidFormat = state.evidence.utr.trim().length === 0 || utrDigits === 12 || state.evidence.utr.trim().length >= 10;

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
        message: 'Paste a bank or UPI debit SMS first, or tap "Try sample SMS".',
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
          message: 'No transaction fields recognized. Please enter the amount and UTR manually below.',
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
        type: parsed.missingFields.length === 0 ? 'success' : 'partial',
        message:
          parsed.missingFields.length === 0
            ? 'All key fields extracted and filled below.'
            : 'Some fields filled. Please double-check any missing details below.',
        matched: parsed.matchedFields,
        missing: parsed.missingFields,
      });
    } finally {
      setIsParsingSms(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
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

    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : null;
      // Keep localStorage light: store dataUrl only if under ~1.2 MB
      const persistableUrl = file.size <= 1.2 * 1024 * 1024 ? rawUrl : null;
      const uploaded: UploadedScreenshot = {
        name: file.name,
        sizeBytes: file.size,
        type: file.type,
        dataUrl: rawUrl ?? persistableUrl,
        uploadedAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        screenshot: uploaded,
        checklist: { ...prev.checklist, 'preserve-evidence': true },
      }));
    };
    reader.onerror = () => {
      setShotError('Could not read that image. Please try another screenshot.');
    };
    reader.readAsDataURL(file);
  };

  const handleDemoOcrScan = async () => {
    if (!state.screenshot) return;
    setIsScanningShot(true);
    try {
      const ocr = await simulateScreenshotOcr(state.screenshot.name);
      setState((prev) => ({
        ...prev,
        screenshot: prev.screenshot
          ? { ...prev.screenshot, ocrSimulated: true, ocrSummary: ocr.summary }
          : null,
        evidence: {
          ...prev.evidence,
          amount: prev.evidence.amount || ocr.amount,
          utr: prev.evidence.utr || ocr.utr,
          beneficiaryUpi: prev.evidence.beneficiaryUpi || ocr.beneficiaryUpi,
        },
      }));
    } finally {
      setIsScanningShot(false);
    }
  };

  const handleCopy = async (kind: 'script' | 'report') => {
    const text =
      kind === 'script'
        ? callScript
        : buildEvidenceReportText(state.evidence, state.screenshot);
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
    setCopiedTarget(kind);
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

  const handleSaveDraftCase = async () => {
    setIsSavingDraft(true);
    try {
      const res = await submitGoldenHourCaseDraft(state.evidence);
      setDraftRefId(res.referenceId);
      setState((prev) => ({ ...prev, caseSavedAt: Date.now() }));
    } finally {
      setIsSavingDraft(false);
    }
  };

  const startedLabel = new Date(state.startedAt).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // SVG progress ring geometry
  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - progressPct / 100);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Golden Hour Protocol"
        subtitle="UPI fraud recovery"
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
        {/* LEFT STICKY RAIL: Timer + Checklist */}
        <div className="flex flex-col gap-5 lg:sticky lg:top-24 lg:col-span-5">
        {/* 1. HERO COUNTDOWN CARD */}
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
              {isExpired
                ? 'Window ended — keep reporting'
                : urgencyTone === 'red'
                ? 'Final minutes · Act now'
                : urgencyTone === 'amber'
                ? 'Under 30 min remaining'
                : 'Recovery window active'}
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
              <p className="text-[17px] font-extrabold leading-snug text-slate-900">
                Call now. Still report even if the timer ends.
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Started at <strong className="text-slate-800">{startedLabel}</strong>. This timer
                survives page refresh so you never lose track.
              </p>
            </div>
          </div>

          {/* Primary urgent CTAs */}
          <div className="no-print mt-5 flex flex-col gap-2.5">
            <a
              href="tel:1930"
              className="flex min-h-[62px] w-full items-center justify-center gap-2.5 rounded-2xl bg-red-600 px-5 text-lg font-extrabold text-white shadow-md shadow-red-600/20 transition hover:bg-red-700 active:scale-[0.98]"
            >
              <PhoneCall className="h-5 w-5" />
              <span>Call 1930 Now</span>
            </a>

            <div className="grid grid-cols-2 gap-2.5">
              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98]"
              >
                <span>cybercrime.gov.in</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
              </a>

              <a
                href={`tel:${selectedBank?.fraudHelpline ?? '1930'}`}
                className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98]"
              >
                <PhoneCall className="h-3.5 w-3.5 text-slate-600" />
                <span className="truncate">
                  {selectedBank ? `${selectedBank.shortName} Desk` : 'Bank Desk'}
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* 2. QUICK CHECKLIST */}
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">First-hour checklist</h2>
              <p className="text-xs text-slate-500">Tap each step as you complete it</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold tabular-nums text-slate-800">
              {completedSteps}/{RECOVERY_STEPS.length} done
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-700 transition-all duration-300"
              style={{ width: `${(completedSteps / RECOVERY_STEPS.length) * 100}%` }}
            />
          </div>

          <ul className="mt-3 space-y-2">
            {RECOVERY_STEPS.map((step, idx) => {
              const checked = Boolean(state.checklist[step.id]);
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    onClick={() => handleToggleChecklist(step.id)}
                    className={[
                      'flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.99]',
                      checked
                        ? 'border-teal-200 bg-teal-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition',
                        checked
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-slate-300 bg-white text-slate-600',
                      ].join(' ')}
                    >
                      {checked ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={[
                          'text-sm font-bold',
                          checked ? 'text-teal-900 line-through decoration-teal-600/50' : 'text-slate-900',
                        ].join(' ')}
                      >
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-snug text-slate-600">{step.detail}</p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        </div>

        {/* RIGHT WORKSPACE: SMS Parser + Form + Screenshot + Script */}
        <div className="flex flex-col gap-5 lg:col-span-7">
        {/* 3. PASTE FROM SMS PARSER */}
        <section className="no-print rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                <Sparkles className="h-4 w-4 text-slate-700" />
                <span>Paste from SMS</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Paste your bank debit alert to auto-fill amount, UTR, UPI ID & time.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setState((prev) => ({ ...prev, smsRaw: SAMPLE_SMS_DEBIT }));
                setSmsFeedback(null);
              }}
              className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
            >
              Try sample SMS
            </button>
          </div>

          <textarea
            value={state.smsRaw}
            onChange={(e) => setState((prev) => ({ ...prev, smsRaw: e.target.value }))}
            rows={4}
            placeholder="e.g. Sent Rs.5000.00 from HDFC Bank to scammer@ybl on 29-12-26 11:20. UPI Ref No 436218904512."
            className="mt-3 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
          />

          <button
            type="button"
            disabled={isParsingSms}
            onClick={handleParseSms}
            className="mt-2.5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60 active:scale-[0.98]"
          >
            {isParsingSms ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Parsing SMS details...</span>
              </>
            ) : (
              <>
                <ScanText className="h-4 w-4" />
                <span>Parse & Fill Details</span>
              </>
            )}
          </button>

          {smsFeedback && (
            <div
              role="status"
              className={[
                'mt-3 rounded-2xl border p-3 text-xs leading-relaxed',
                smsFeedback.type === 'success'
                  ? 'border-teal-200 bg-teal-50 text-teal-900'
                  : smsFeedback.type === 'partial'
                  ? 'border-amber-200 bg-amber-50 text-amber-950'
                  : 'border-red-200 bg-red-50 text-red-900',
              ].join(' ')}
            >
              <p className="font-bold">{smsFeedback.message}</p>
              {smsFeedback.matched && smsFeedback.matched.length > 0 && (
                <p className="mt-1">
                  <strong>Filled:</strong> {smsFeedback.matched.join(', ')}
                </p>
              )}
              {smsFeedback.missing && smsFeedback.missing.length > 0 && (
                <p className="mt-0.5">
                  <strong>Still check:</strong> {smsFeedback.missing.join(', ')}
                </p>
              )}
            </div>
          )}
        </section>

        {/* 4. TRANSACTION DETAILS FORM */}
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">Transaction details</h2>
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

          {state.evidence.isSampleData && (
            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p className="leading-snug">
                <strong>SAMPLE DATA PRE-FILLED.</strong> Replace these example details with your
                real transaction before calling 1930 or filing on cybercrime.gov.in.
              </p>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* Amount */}
            <div>
              <label
                htmlFor="gh-amount"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
              >
                Amount Lost (₹)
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
                  placeholder="e.g. 14500"
                  className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-8 font-mono text-base font-semibold tabular-nums text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* UTR */}
            <div>
              <label
                htmlFor="gh-utr"
                className="mb-1 flex items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-600"
              >
                <span>UTR / UPI Ref No.</span>
                <span className="font-mono text-[10px] font-medium normal-case text-slate-400">
                  Usually 12 digits
                </span>
              </label>
              <input
                id="gh-utr"
                type="text"
                inputMode="numeric"
                value={state.evidence.utr}
                onChange={(e) => updateEvidence({ utr: e.target.value, isSampleData: false })}
                placeholder="436218904512"
                className={[
                  'min-h-[50px] w-full rounded-xl border bg-slate-50 px-3.5 font-mono text-base font-semibold tracking-wide text-slate-900 focus:bg-white focus:outline-none',
                  isUtrValidFormat
                    ? 'border-slate-200 focus:border-slate-900'
                    : 'border-amber-400 focus:border-amber-600',
                ].join(' ')}
              />
              {!isUtrValidFormat && (
                <p className="mt-1 text-[11px] font-medium text-amber-800">
                  Double-check your UTR — Indian UPI references are normally 12 digits.
                </p>
              )}
            </div>

            {/* Beneficiary UPI ID */}
            <div className="sm:col-span-2">
              <label
                htmlFor="gh-upi"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
              >
                Beneficiary UPI ID (Scammer)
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
                placeholder="name@ybl / name@okaxis"
                className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            {/* Bank */}
            <div>
              <label
                htmlFor="gh-bank"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
              >
                Your Bank
              </label>
              <select
                id="gh-bank"
                value={state.evidence.bank}
                onChange={(e) => updateEvidence({ bank: e.target.value, isSampleData: false })}
                className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
              >
                <option value="">Select your bank...</option>
                {INDIAN_BANKS.map((bank) => (
                  <option key={bank.name} value={bank.name}>
                    {bank.name}
                  </option>
                ))}
              </select>

              {selectedBank && (
                <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800">
                      {selectedBank.shortName} fraud desk: {selectedBank.displayHelpline}
                    </p>
                    {selectedBank.smsHint && (
                      <p className="mt-0.5 text-[11px] text-slate-500">{selectedBank.smsHint}</p>
                    )}
                  </div>
                  <a
                    href={`tel:${selectedBank.fraudHelpline}`}
                    className="no-print shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    Call
                  </a>
                </div>
              )}
            </div>

            {/* Date & Time */}
            <div>
              <label
                htmlFor="gh-datetime"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
              >
                Date & Time of Transaction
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

            {/* App & Scammer phone (compact 2-col) */}
            <div className="grid grid-cols-2 gap-2.5 sm:col-span-2">
              <div>
                <label
                  htmlFor="gh-app"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
                >
                  Payment App
                </label>
                <select
                  id="gh-app"
                  value={state.evidence.paymentApp}
                  onChange={(e) =>
                    updateEvidence({
                      paymentApp: e.target.value as PaymentApp,
                      isSampleData: false,
                    })
                  }
                  className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                >
                  {PAYMENT_APPS.map((app) => (
                    <option key={app} value={app}>
                      {app}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="gh-contact"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
                >
                  Scammer Phone
                </label>
                <input
                  id="gh-contact"
                  type="text"
                  value={state.evidence.scammerContact}
                  onChange={(e) =>
                    updateEvidence({ scammerContact: e.target.value, isSampleData: false })
                  }
                  placeholder="Optional"
                  className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Notes */}
            <div className="sm:col-span-2">
              <label
                htmlFor="gh-notes"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600"
              >
                What happened (short note)
              </label>
              <textarea
                id="gh-notes"
                rows={2}
                value={state.evidence.notes}
                onChange={(e) => updateEvidence({ notes: e.target.value, isSampleData: false })}
                placeholder="Brief note for your cybercrime portal complaint..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* 5. SCREENSHOT EVIDENCE UPLOAD */}
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                <Camera className="h-4 w-4 text-slate-700" />
                <span>Payment screenshot</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Attach the UPI receipt so everything stays ready for cybercrime.gov.in.
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {!state.screenshot ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="no-print mt-3 flex min-h-[124px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-slate-500 hover:bg-slate-100 active:scale-[0.99]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs">
                <Upload className="h-5 w-5" />
              </div>
              <span className="text-sm font-bold text-slate-900">
                Tap to upload screenshot
              </span>
              <span className="text-xs text-slate-500">PNG, JPG, or WebP · Kept on your device</span>
            </button>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                {state.screenshot.dataUrl ? (
                  <img
                    src={state.screenshot.dataUrl}
                    alt="Uploaded payment screenshot preview"
                    className="max-h-60 w-full object-contain bg-slate-900/5"
                  />
                ) : (
                  <div className="flex items-center gap-3 p-4 text-slate-600">
                    <ImageIcon className="h-6 w-6 shrink-0" />
                    <span className="text-xs">
                      Screenshot attached (preview omitted on refresh to save browser storage).
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {state.screenshot.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {Math.max(1, Math.round(state.screenshot.sizeBytes / 1024))} KB · Attached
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

              {isScanningShot ? (
                <LoadingCard
                  title="Scanning screenshot (demo OCR)..."
                  subtitle="Extracting receipt fields locally until the backend connects."
                />
              ) : (
                <button
                  type="button"
                  onClick={handleDemoOcrScan}
                  className="no-print flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-800 transition hover:bg-slate-100"
                >
                  <ScanText className="h-4 w-4" />
                  <span>Auto-read screenshot (Demo OCR)</span>
                </button>
              )}

              {state.screenshot.ocrSimulated && state.screenshot.ocrSummary && (
                <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11.5px] text-slate-600">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <span>{state.screenshot.ocrSummary}</span>
                </div>
              )}
            </div>
          )}

          {shotError && (
            <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {shotError}
            </p>
          )}
        </section>

        {/* 6. 1930 CALL SCRIPT & EXPORT PACK */}
        <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                <FileText className="h-4 w-4 text-slate-700" />
                <span>Ready-to-read 1930 script</span>
              </h2>
              <p className="text-xs text-slate-500">
                Updates live with {formatCurrencyInr(state.evidence.amount)} & your UTR
              </p>
            </div>
          </div>

          <blockquote className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-[13.5px] leading-relaxed text-slate-800">
            “{callScript}”
          </blockquote>

          <div className="no-print mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => handleCopy('script')}
              className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-sm font-bold text-white transition hover:bg-slate-800 active:scale-[0.98]"
            >
              {copiedTarget === 'script' ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Script copied</span>
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-4 w-4" />
                  <span>Copy script</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleCopy('report')}
              className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50 active:scale-[0.98]"
            >
              {copiedTarget === 'report' ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-teal-700" />
                  <span>Report copied</span>
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-4 w-4" />
                  <span>Copy report</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              <Download className="h-4 w-4" />
              <span>Download .txt</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              <Printer className="h-4 w-4" />
              <span>Print / PDF</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isSavingDraft}
            onClick={handleSaveDraftCase}
            className="no-print mt-2.5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-4 text-sm font-bold text-teal-900 transition hover:bg-teal-100 disabled:opacity-60"
          >
            {isSavingDraft ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving local case draft...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {state.caseSavedAt ? 'Update saved draft' : 'Save case draft on device'}
                </span>
              </>
            )}
          </button>

          {state.caseSavedAt && (
            <p className="mt-2 text-center text-[11.5px] font-medium text-teal-800">
              Saved locally{draftRefId ? ` (${draftRefId})` : ''} · Backend submission will connect
              once <code>api/</code> is ready.
            </p>
          )}
        </section>

        {/* Cross-link to BlastRadius */}
        <Link
          to="/blast-radius"
          className="no-print flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-800 shadow-xs transition hover:bg-slate-50 active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <Radar className="h-5 w-5 text-slate-600" />
            <div>
              <p className="text-sm font-bold">Shared OTP or installed an app?</p>
              <p className="text-xs text-slate-500">Check your Blast Radius exposure map</p>
            </div>
          </div>
          <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
        </Link>
        </div>
      </main>
    </div>
  );
}
