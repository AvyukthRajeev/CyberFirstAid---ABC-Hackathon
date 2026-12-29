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
  History,
  Image as ImageIcon,
  Info,
  Loader2,
  Maximize2,
  PackageCheck,
  PhoneCall,
  Printer,
  Radar,
  RotateCcw,
  Save,
  ScanText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { LoadingCard } from '../components/LoadingCard';
import AgentGate from '../components/AgentGate';
import SlideCommit from '../components/SlideCommit';
import { findBankByName, INDIAN_BANKS } from '../data/banks';
import {
  createEmptyEvidence,
  createSampleEvidence,
  SAMPLE_SMS_DEBIT,
} from '../data/samples';
import { parseSmsMessage } from '../services/api';
import type {
  ActionLogEntry,
  GoldenHourEvidence,
  GoldenHourState,
  SavedCaseRecord,
  UploadedScreenshot,
} from '../types/incident';
import { computeSha256Hex } from '../utils/hash';
import {
  buildBankFreezeRequest,
  buildCompletePackageText,
  buildFamilyShareSummary,
} from '../utils/casePackage';
import {
  build1930CallScript,
  buildEvidenceReportText,
  formatCurrencyInr,
  formatReadableDateTime,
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

const STEPPER_ITEMS = [
  { id: 'gh-step-1', num: '1', label: 'Details' },
  { id: 'gh-step-2', num: '2', label: 'Proof' },
  { id: 'gh-step-3', num: '3', label: 'Report' },
  { id: 'gh-step-4', num: '4', label: 'Lockdown' },
];

const CASE_HISTORY_KEY = 'cfa.caseHistory.v1';

function makeLog(label: string): ActionLogEntry {
  return { id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: Date.now(), label };
}

function createInitialState(): GoldenHourState {
  const existing = readStorage<GoldenHourState | null>(STORAGE_KEYS.goldenHour, null);
  if (existing && typeof existing.startedAt === 'number' && existing.evidence) {
    return {
      ...existing,
      actionLog: existing.actionLog ?? [makeLog('Golden Hour session resumed')],
    };
  }
  return {
    startedAt: Date.now(),
    evidence: createSampleEvidence(),
    checklist: {},
    smsRaw: '',
    screenshot: null,
    caseSavedAt: null,
    ackNumber: '',
    bankTicketId: '',
    actionLog: [makeLog('Golden Hour 60:00 countdown started')],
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
  const [onCallOpen, setOnCallOpen] = useState(false);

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

  // Guided step view state (prevents overwhelming first-time users)
  const [activeStep, setActiveStep] = useState<string>('gh-step-1');
  const [showAllSteps, setShowAllSteps] = useState(false);

  // Copy states
  const [copiedTarget, setCopiedTarget] = useState<
    'summary' | 'hash' | 'report' | 'freeze' | 'package' | 'family' | null
  >(null);
  const [caseHistory, setCaseHistory] = useState<SavedCaseRecord[]>(() =>
    readStorage<SavedCaseRecord[]>(CASE_HISTORY_KEY, [])
  );

  useEffect(() => {
    writeStorage(CASE_HISTORY_KEY, caseHistory.slice(0, 12));
  }, [caseHistory]);

  const appendLog = (label: string) => {
    setState((prev) => ({
      ...prev,
      actionLog: [makeLog(label), ...(prev.actionLog ?? [])].slice(0, 25),
    }));
  };

  useEffect(() => {
    const saved = writeStorage(STORAGE_KEYS.goldenHour, state);
    if (!saved && state.screenshot?.dataUrl) {
      writeStorage(STORAGE_KEYS.goldenHour, {
        ...state,
        screenshot: { ...state.screenshot, dataUrl: null },
      });
    }
  }, [state]);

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

  const timeSinceTxLabel = useMemo(() => {
    if (!state.evidence.dateTime) return null;
    const txTime = new Date(state.evidence.dateTime).getTime();
    if (!Number.isFinite(txTime) || txTime > nowMs) return null;
    const diffMin = Math.floor((nowMs - txTime) / 60000);
    if (diffMin < 1) return 'Paid just now';
    if (diffMin < 60) return `Paid ${diffMin} min ago`;
    const hrs = Math.floor(diffMin / 60);
    const mins = diffMin % 60;
    if (hrs < 24) return mins > 0 ? `Paid ${hrs} hr ${mins} min ago` : `Paid ${hrs} hr ago`;
    const days = Math.floor(hrs / 24);
    return `Paid ${days} day${days > 1 ? 's' : ''} ago — still worth reporting`;
  }, [state.evidence.dateTime, nowMs]);

  const callSummary = useMemo(
    () => build1930CallScript(state.evidence),
    [state.evidence]
  );

  const bankFreezeText = useMemo(
    () => buildBankFreezeRequest(state.evidence),
    [state.evidence]
  );

  const familySummaryText = useMemo(
    () => buildFamilyShareSummary(state.evidence, state.ackNumber, state.bankTicketId),
    [state.evidence, state.ackNumber, state.bankTicketId]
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
    const item = LOCKDOWN_ITEMS.find((i) => i.id === id);
    const willCheck = !state.checklist[id];
    setState((prev) => ({
      ...prev,
      checklist: {
        ...prev.checklist,
        [id]: willCheck,
      },
      actionLog: item
        ? [
            makeLog(`${willCheck ? 'Completed' : 'Unchecked'}: ${item.title}`),
            ...(prev.actionLog ?? []),
          ].slice(0, 25)
        : prev.actionLog,
    }));
  };

  const scrollToStep = (id: string) => {
    setActiveStep(id);
    if (showAllSteps) {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeStepIdx = Math.max(
    0,
    STEPPER_ITEMS.findIndex((s) => s.id === activeStep)
  );
  const stepGuides: Record<string, { title: string; hint: string }> = {
    'gh-step-1': {
      title: 'Step 1 of 4 · Add details',
      hint: 'Paste your bank SMS to auto-fill the amount, UTR number, and bank—or type them yourself.',
    },
    'gh-step-2': {
      title: 'Step 2 of 4 · Save your proof',
      hint: 'Attach a payment screenshot so we can stamp a digital fingerprint on your device.',
    },
    'gh-step-3': {
      title: 'Step 3 of 4 · Report now',
      hint: 'Use the ready-to-read script on your 1930 call, save your complaint number, and export your case.',
    },
    'gh-step-4': {
      title: 'Step 4 of 4 · Lock down',
      hint: 'Check off each security step so the scammer cannot cause any further harm.',
    },
  };
  const currentGuide = stepGuides[activeStep] ?? stepGuides['gh-step-1'];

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
        actionLog: [makeLog('Parsed transaction details from SMS'), ...(prev.actionLog ?? [])].slice(
          0,
          25
        ),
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
        actionLog: [
          makeLog(`Evidence secured (${file.name}, SHA-256)`),
          ...(prev.actionLog ?? []),
        ].slice(0, 25),
      }));
    } catch {
      setShotError('Could not read that image. Please try another screenshot.');
    } finally {
      setIsSecuringEvidence(false);
    }
  };

  const handleCopyText = async (
    text: string,
    target: 'summary' | 'hash' | 'report' | 'freeze' | 'package' | 'family'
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
    const labelMap: Record<typeof target, string> = {
      summary: 'Copied complaint summary for 1930',
      hash: 'Copied SHA-256 evidence fingerprint',
      report: 'Copied evidence report',
      freeze: 'Copied bank freeze request',
      package: 'Copied Complete Golden Hour Package',
      family: 'Copied Family Mode update',
    };
    appendLog(labelMap[target]);
    window.setTimeout(() => setCopiedTarget(null), 2200);
  };

  const handleSaveCaseToHistory = () => {
    const record: SavedCaseRecord = {
      id: `case-${Date.now()}`,
      savedAt: Date.now(),
      evidence: state.evidence,
      checklist: state.checklist,
      ackNumber: state.ackNumber,
      bankTicketId: state.bankTicketId,
      sha256Hash: state.screenshot?.sha256Hash,
      screenshotName: state.screenshot?.name,
      actionLog: state.actionLog ?? [],
    };
    setCaseHistory((prev) => [record, ...prev].slice(0, 12));
    setState((prev) => ({
      ...prev,
      caseSavedAt: record.savedAt,
      actionLog: [makeLog('Saved case snapshot to local history'), ...(prev.actionLog ?? [])].slice(
        0,
        25
      ),
    }));
  };

  const handleReopenCase = (record: SavedCaseRecord) => {
    setState((prev) => ({
      ...prev,
      evidence: record.evidence,
      checklist: record.checklist,
      ackNumber: record.ackNumber ?? '',
      bankTicketId: record.bankTicketId ?? '',
      caseSavedAt: record.savedAt,
      actionLog: [makeLog('Re-opened saved case from history'), ...record.actionLog].slice(0, 25),
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleShareFamily = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'CyberFirstAid — Family Support Update',
          text: familySummaryText,
        });
        appendLog('Shared Family Mode update');
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await handleCopyText(familySummaryText, 'family');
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

  const haloClass =
    urgencyTone === 'red'
      ? 'bg-red-500/30 dark:bg-red-500/35'
      : urgencyTone === 'amber'
      ? 'bg-amber-400/30 dark:bg-amber-500/30'
      : 'bg-sky-400/20 dark:bg-sky-500/25';

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Golden Hour Protocol"
        subtitle="Stay calm. Do these steps one by one."
        right={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOnCallOpen(true)}
              className="hidden h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 shadow-xs transition hover:bg-slate-50 dark:border-white/15 dark:bg-white/10 dark:text-white sm:inline-flex"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>On-Call Mode</span>
            </button>
            <span
              className={[
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-bold tabular-nums',
                urgencyTone === 'red'
                  ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                  : urgencyTone === 'amber'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                  : 'bg-slate-900 text-white dark:bg-white/15 dark:text-white',
              ].join(' ')}
            >
              <Clock className="h-3 w-3" />
              {formatCountdown(secondsLeft)}
            </span>
          </div>
        }
      />

      {/* Top one-tap emergency call strip (help before form filling) */}
      <div className="no-print px-4 pt-3 md:px-6">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-red-200/80 bg-red-50/80 p-2 dark:border-red-500/35 dark:bg-red-950/35">
          <a
            href="tel:1930"
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-xs font-extrabold text-white shadow-xs transition hover:bg-red-700 active:scale-[0.98] sm:flex-none sm:text-sm"
          >
            <PhoneCall className="h-4 w-4 shrink-0" />
            <span>Call 1930 (Free · 24×7)</span>
          </a>
          {selectedBank?.fraudHelpline ? (
            <a
              href={`tel:${selectedBank.fraudHelpline.replace(/[^0-9+]/g, '')}`}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl border border-red-300 bg-white px-4 text-xs font-bold text-red-900 transition hover:bg-red-50 active:scale-[0.98] dark:border-red-400/35 dark:bg-white/10 dark:text-red-100 sm:flex-none"
            >
              <PhoneCall className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Call {selectedBank.name}</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => scrollToStep('gh-step-3')}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white/80 px-3 text-xs font-bold text-red-900 transition hover:bg-white dark:border-white/15 dark:bg-white/5 dark:text-red-100 sm:flex-none"
            >
              <span>Bank fraud numbers</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick-step horizontal guided navigation bar */}
      <div className="no-print px-4 pt-4 md:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="grid flex-1 grid-cols-4 gap-1.5 rounded-2xl border border-slate-200/80 bg-white/85 p-1.5 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-white/5">
            {STEPPER_ITEMS.map((step) => {
              const isActive = !showAllSteps && activeStep === step.id;
              const isComplete =
                (step.id === 'gh-step-1' && !state.evidence.isSampleData && Boolean(state.evidence.utr)) ||
                (step.id === 'gh-step-2' && Boolean(state.screenshot?.sha256Hash)) ||
                (step.id === 'gh-step-3' && Boolean(state.ackNumber?.trim())) ||
                (step.id === 'gh-step-4' && doneCount === LOCKDOWN_ITEMS.length);

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => scrollToStep(step.id)}
                  aria-current={isActive ? 'step' : undefined}
                  className={[
                    'flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 text-[11px] font-bold transition active:scale-[0.98] sm:text-xs',
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-900'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold',
                      isComplete
                        ? 'bg-emerald-600 text-white'
                        : isActive
                        ? 'bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900'
                        : 'bg-slate-200 text-slate-800 dark:bg-white/15 dark:text-white',
                    ].join(' ')}
                  >
                    {isComplete ? <Check className="h-3 w-3 stroke-[3]" /> : step.num}
                  </span>
                  <span className="truncate">{step.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setShowAllSteps((prev) => !prev)}
            className="shrink-0 self-end rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 shadow-xs transition hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 sm:self-auto"
          >
            {showAllSteps ? 'Step-by-step view' : 'Show all steps'}
          </button>
        </div>
      </div>

      <main className="grid flex-1 grid-cols-1 items-start gap-6 px-4 pt-5 pb-12 md:px-6 lg:grid-cols-12 lg:gap-7">
        {/* LEFT STICKY RAIL: Timer + Slide to Call + Current step guide */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
          {/* Countdown card with ambient urgency halo */}
          <section
            aria-label="Golden Hour countdown timer"
            className={[
              'relative overflow-hidden rounded-3xl border bg-white p-5 shadow-sm transition-colors dark:bg-[#111827]',
              urgencyTone === 'red'
                ? 'border-red-300 dark:border-red-500/45'
                : urgencyTone === 'amber'
                ? 'border-amber-300 dark:border-amber-500/40'
                : 'border-slate-200 dark:border-white/10',
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={[
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide',
                  urgencyTone === 'red'
                    ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                    : urgencyTone === 'amber'
                    ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                    : 'bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-200',
                ].join(' ')}
              >
                <span
                  className={[
                    'h-2 w-2 rounded-full',
                    urgencyTone === 'red'
                      ? 'bg-red-600 animate-pulse-soft'
                      : urgencyTone === 'amber'
                      ? 'bg-amber-500'
                      : 'bg-sky-500',
                  ].join(' ')}
                />
                {isExpired ? '00:00 reached' : 'Golden Hour timer'}
              </span>

              <button
                type="button"
                onClick={handleRestartTimer}
                className="no-print inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{confirmReset ? 'Tap to confirm' : 'Reset 60:00'}</span>
              </button>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div className="relative flex h-[126px] w-[126px] shrink-0 items-center justify-center">
                {/* Ambient breathing urgency halo */}
                <div
                  aria-hidden="true"
                  className={`animate-halo pointer-events-none absolute inset-1 rounded-full blur-xl ${haloClass}`}
                />
                <svg className="relative h-full w-full -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                  <circle
                    cx="64"
                    cy="64"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-700/80"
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
                        ? '#F59E0B'
                        : '#0EA5E9'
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
                        ? 'text-red-700 dark:text-red-400'
                        : urgencyTone === 'amber'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-slate-900 dark:text-white',
                    ].join(' ')}
                  >
                    {formatCountdown(secondsLeft)}
                  </span>
                  <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    of 60:00
                  </span>
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold leading-snug text-slate-900 dark:text-white">
                  {isExpired
                    ? 'Keep going. It is still worth reporting.'
                    : 'Act fast. The sooner you report, the better the chance of freezing the money.'}
                </p>
                {timeSinceTxLabel && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200">
                    <Clock className="h-3 w-3 shrink-0" />
                    <span>{timeSinceTxLabel}</span>
                  </p>
                )}
                <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Stay calm. Do these steps one by one.
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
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
              <div className="flex w-full items-center justify-between px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span>National Cyber Crime Helpline · Free 24×7</span>
                <button
                  type="button"
                  onClick={() => setOnCallOpen(true)}
                  className="inline-flex items-center gap-1 font-bold text-slate-900 underline underline-offset-2 dark:text-white"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>On-Call Mode</span>
                </button>
              </div>
            </div>
          </section>

          {/* Concise orientation card for first-time users */}
          {!showAllSteps && (
            <section className="no-print rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#111827]">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                {currentGuide.title}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {currentGuide.hint}
              </p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all duration-300"
                  style={{ width: `${((activeStepIdx + 1) / STEPPER_ITEMS.length) * 100}%` }}
                />
              </div>
            </section>
          )}
        </div>

        {/* RIGHT WORKSPACE (spacious single-step focus by default) */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Section 1: What was paid? */}
          <section
            id="gh-step-1"
            className={[
              'scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#111827] sm:p-6',
              !showAllSteps && activeStep !== 'gh-step-1' ? 'hidden' : '',
            ].join(' ')}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                1. What was paid?
              </h2>
              <div className="no-print flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateEvidence(createSampleEvidence())}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                >
                  Load sample
                </button>
                <button
                  type="button"
                  onClick={() => updateEvidence(createEmptyEvidence())}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-400"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="no-print mt-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-white/10 dark:bg-white/5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="gh-sms"
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  <Sparkles className="h-3.5 w-3.5 text-slate-600 dark:text-amber-300" />
                  <span>Paste from SMS (optional)</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) => ({ ...prev, smsRaw: SAMPLE_SMS_DEBIT }));
                    setSmsFeedback(null);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-white/10 dark:text-white"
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
                className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-white/10 dark:bg-[#0B0F17] dark:text-white dark:focus:border-sky-400"
              />
              <button
                type="button"
                disabled={isParsingSms}
                onClick={handleParseSms}
                className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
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
                    'mt-2 rounded-xl border px-3 py-2 text-xs font-semibold',
                    smsFeedback.type === 'success'
                      ? 'border-teal-200 bg-teal-50 text-teal-900 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-200'
                      : 'border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-200',
                  ].join(' ')}
                >
                  {smsFeedback.message}
                </p>
              )}
            </div>

            {state.evidence.isSampleData && (
              <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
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
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400"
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
                    className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-8 font-mono text-base font-semibold tabular-nums text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0F17] dark:text-white dark:focus:border-sky-400"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="gh-utr"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400"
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
                    'min-h-[50px] w-full rounded-xl border bg-slate-50 px-3.5 font-mono text-base font-semibold tracking-wide text-slate-900 focus:bg-white focus:outline-none dark:bg-[#0B0F17] dark:text-white',
                    isUtrValidFormat
                      ? 'border-slate-200 focus:border-slate-900 dark:border-white/10 dark:focus:border-sky-400'
                      : 'border-amber-400 focus:border-amber-600',
                  ].join(' ')}
                />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  12-digit number in your UPI app or bank SMS
                </p>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="gh-upi"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400"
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
                  className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0F17] dark:text-white dark:focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="gh-bank"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400"
                >
                  Your bank
                </label>
                <select
                  id="gh-bank"
                  value={state.evidence.bank}
                  onChange={(e) => updateEvidence({ bank: e.target.value, isSampleData: false })}
                  className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0F17] dark:text-white"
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
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400"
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
                  className="min-h-[50px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#0B0F17] dark:text-white"
                />
              </div>
            </div>
            {!showAllSteps && (
              <div className="no-print mt-6 flex justify-end border-t border-slate-200/80 pt-4 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => scrollToStep('gh-step-2')}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-extrabold text-white transition hover:bg-slate-800 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                >
                  Next: Save your proof →
                </button>
              </div>
            )}
          </section>

          {/* Section 2: Save your proof (Real SHA-256 Evidence Vault seal) */}
          <section
            id="gh-step-2"
            className={[
              'scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#111827] sm:p-6',
              !showAllSteps && activeStep !== 'gh-step-2' ? 'hidden' : '',
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                <Camera className="h-4.5 w-4.5 text-slate-700 dark:text-slate-300" />
                <span>2. Save your proof</span>
              </h2>
              {state.screenshot?.sha256Hash && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[10.5px] font-bold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified · SHA-256
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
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
                className="no-print mt-3 flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-slate-500 hover:bg-slate-100 active:scale-[0.99] dark:border-white/15 dark:bg-white/5 dark:hover:border-white/30 dark:hover:bg-white/10"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs dark:bg-white/10 dark:text-white">
                  <Upload className="h-5 w-5" />
                </div>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  Upload screenshot
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  PNG, JPG, or WebP · Stays on device
                </span>
              </button>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-black/30">
                  {state.screenshot.dataUrl ? (
                    <img
                      src={state.screenshot.dataUrl}
                      alt="Uploaded evidence preview"
                      className="max-h-60 w-full object-contain"
                    />
                  ) : (
                    <div className="flex items-center gap-3 p-4 text-slate-600 dark:text-slate-300">
                      <ImageIcon className="h-6 w-6 shrink-0" />
                      <span className="text-xs">
                        Evidence attached (preview omitted after refresh to save browser storage).
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2.5 dark:border-white/10 dark:bg-[#111827]">
                    <div className="min-w-0">
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Evidence secured</span>
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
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
                      className="no-print inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:border-white/10 dark:text-slate-400 dark:hover:bg-red-500/20"
                      aria-label="Remove screenshot"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {state.screenshot.sha256Hash && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-950 dark:text-emerald-200">
                        <Fingerprint className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                        <span>Digital fingerprint (SHA-256)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(state.screenshot!.sha256Hash!, 'hash')
                        }
                        className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-100"
                      >
                        {copiedTarget === 'hash' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="mt-1.5 break-all rounded-lg border border-emerald-100 bg-white px-2.5 py-2 font-mono text-[11px] font-medium text-slate-800 dark:border-white/10 dark:bg-[#0B0F17] dark:text-emerald-200">
                      {state.screenshot.sha256Hash}
                    </p>
                    <p className="mt-1.5 text-[11px] text-emerald-900/90 dark:text-emerald-200/80">
                      If the file changes, this code changes.
                    </p>
                  </div>
                )}
              </div>
            )}

            {shotError && (
              <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-500/15 dark:text-red-300">
                {shotError}
              </p>
            )}

            <p className="mt-3 text-xs font-medium text-slate-600 dark:text-slate-400">
              Do not delete the chat, SMS or call log.
            </p>
            {!showAllSteps && (
              <div className="no-print mt-6 flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => scrollToStep('gh-step-1')}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
                >
                  ← Back: Details
                </button>
                <button
                  type="button"
                  onClick={() => scrollToStep('gh-step-3')}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-extrabold text-white transition hover:bg-slate-800 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                >
                  Next: Report now →
                </button>
              </div>
            )}
          </section>

          {/* Section 3: Report now + Complaint Reference Tracker */}
          <section
            id="gh-step-3"
            className={[
              'scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#111827] sm:p-6',
              !showAllSteps && activeStep !== 'gh-step-3' ? 'hidden' : '',
            ].join(' ')}
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white sm:text-lg">
              <PhoneCall className="h-4.5 w-4.5 text-red-600 dark:text-red-400" />
              <span>3. Report now</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Do the 3 quick actions below. Extra tools are neatly tucked underneath.
            </p>

            {/* Single calm safety banner (OTP + recovery scams) */}
            <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-3 text-xs leading-relaxed text-amber-950 dark:border-amber-500/35 dark:bg-amber-500/12 dark:text-amber-100">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <p>
                <strong>Stay safe:</strong> Never share an OTP or UPI PIN, and ignore anyone
                charging a fee to “recover your money”. Only <strong>1930</strong>,{' '}
                <strong>cybercrime.gov.in</strong>, and your bank can help.
              </p>
            </div>

            {/* A. Read this on the call */}
            <div className="mt-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-extrabold text-white">
                  A
                </span>
                <span>Read this out when you call 1930</span>
              </h3>
              <blockquote className="mt-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-[14px] leading-relaxed text-slate-900 dark:border-white/10 dark:bg-[#0B0F17] dark:text-slate-100">
                “{callSummary}”
              </blockquote>

              <div className="no-print mt-3">
                <AgentGate
                  title="Export call summary?"
                  description="Copy, download, or print your ready-to-read 1930 script."
                  folderColor="#ffbf4a"
                  accentColor="#0f172a"
                  secondaryLabel="Copy now"
                  onSecondary={() => void handleCopyText(callSummary, 'summary')}
                  options={[
                    {
                      id: 'copy',
                      label: 'Copy',
                      icon: <ClipboardCopy className="h-3.5 w-3.5 shrink-0" />,
                      actionLabel: copiedTarget === 'summary' ? 'Copied' : 'Copy summary',
                      settledTitle: 'Summary copied',
                      settledDescription: 'Paste it anywhere or read it on your 1930 call.',
                      onConfirm: () => void handleCopyText(callSummary, 'summary'),
                    },
                    {
                      id: 'txt',
                      label: '.txt',
                      icon: <Download className="h-3.5 w-3.5 shrink-0" />,
                      actionLabel: 'Download .txt',
                      settledTitle: 'Report downloaded',
                      settledDescription: 'Saved as a text file on your device.',
                      onConfirm: handleDownloadTxt,
                    },
                    {
                      id: 'print',
                      label: 'Print / PDF',
                      icon: <Printer className="h-3.5 w-3.5 shrink-0" />,
                      actionLabel: 'Print / PDF',
                      settledTitle: 'Print dialog opened',
                      settledDescription: 'Choose "Save as PDF" to keep a clean copy.',
                      onConfirm: () => window.print(),
                    },
                  ]}
                />
              </div>
            </div>

            {/* B. Save complaint number */}
            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[10px] font-extrabold text-white dark:bg-white dark:text-slate-900">
                  B
                </span>
                <span>Save your complaint number</span>
              </h3>
              <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                Write down the number 1930 or your bank gives you (stored only on this device).
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="gh-ack"
                    className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                  >
                    1930 / cybercrime.gov.in Ack #
                  </label>
                  <input
                    id="gh-ack"
                    type="text"
                    value={state.ackNumber ?? ''}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, ackNumber: e.target.value }))
                    }
                    placeholder="e.g. 31912260001234"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none dark:border-white/10 dark:bg-[#0B0F17] dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gh-ticket"
                    className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                  >
                    Bank fraud ticket ID
                  </label>
                  <input
                    id="gh-ticket"
                    type="text"
                    value={state.bankTicketId ?? ''}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, bankTicketId: e.target.value }))
                    }
                    placeholder="e.g. SR-8841209"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none dark:border-white/10 dark:bg-[#0B0F17] dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* C. File online */}
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="no-print mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-900 transition hover:bg-slate-50 active:scale-[0.98] dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-[10px] font-extrabold text-white">
                C
              </span>
              <span>Also file online at cybercrime.gov.in</span>
              <ExternalLink className="h-4 w-4 text-slate-500" />
            </a>

            {/* Extra tools neatly tucked into expandable rows */}
            <div className="no-print mt-5 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                More helpful tools
              </p>

              {/* Collapsible: Bank fraud numbers */}
              <details className="group rounded-2xl border border-slate-200 bg-slate-50/80 dark:border-white/10 dark:bg-white/5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white">
                  <span className="flex items-center gap-2">
                    <PhoneCall className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    Bank fraud phone numbers
                  </span>
                  <span className="text-xs font-semibold text-slate-500 transition group-open:rotate-180">
                    ▾
                  </span>
                </summary>
                <div className="border-t border-slate-200 px-4 pt-3 pb-4 dark:border-white/10">
                  {selectedBank && !selectedBank.isAppOnly && (
                    <a
                      href={`tel:${selectedBank.fraudHelpline}`}
                      className="mb-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800 dark:bg-red-600 dark:hover:bg-red-500"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      <span>
                        Call {selectedBank.shortName}: {selectedBank.displayHelpline}
                      </span>
                    </a>
                  )}
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#0B0F17]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-[10.5px] uppercase tracking-wide text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                        <tr>
                          <th className="px-3 py-2 font-bold">Bank</th>
                          <th className="px-3 py-2 font-bold">Fraud Line</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {INDIAN_BANKS.map((bank) => (
                          <tr
                            key={bank.name}
                            className={
                              selectedBank?.name === bank.name
                                ? 'bg-amber-50/70 dark:bg-amber-500/10'
                                : ''
                            }
                          >
                            <td className="px-3 py-2 font-bold text-slate-900 dark:text-white">
                              {bank.name}
                            </td>
                            <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-200">
                              {bank.isAppOnly ? (
                                <span className="font-sans text-[11px]">{bank.displayHelpline}</span>
                              ) : (
                                <a
                                  href={`tel:${bank.fraudHelpline}`}
                                  className="font-bold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900 dark:text-white dark:decoration-slate-600"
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
                  <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    Bank not listed? Use the number printed on the back of your card.
                  </p>
                </div>
              </details>

              {/* Collapsible: Bank freeze message */}
              <details className="group rounded-2xl border border-slate-200 bg-slate-50/80 dark:border-white/10 dark:bg-white/5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white">
                  <span className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    Bank freeze email draft
                  </span>
                  <span className="text-xs font-semibold text-slate-500 transition group-open:rotate-180">
                    ▾
                  </span>
                </summary>
                <div className="border-t border-slate-200 px-4 pt-3 pb-4 dark:border-white/10">
                  <div className="mb-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleCopyText(bankFreezeText, 'freeze')}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                    >
                      {copiedTarget === 'freeze' ? 'Copied' : 'Copy freeze email'}
                    </button>
                  </div>
                  <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-700 dark:border-white/10 dark:bg-[#0B0F17] dark:text-slate-300">
                    {bankFreezeText}
                  </pre>
                </div>
              </details>

              {/* Collapsible: Save / share / full package */}
              <details className="group rounded-2xl border border-slate-200 bg-slate-50/80 dark:border-white/10 dark:bg-white/5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white">
                  <span className="flex items-center gap-2">
                    <PackageCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    Save, share or export full case
                  </span>
                  <span className="text-xs font-semibold text-slate-500 transition group-open:rotate-180">
                    ▾
                  </span>
                </summary>
                <div className="border-t border-slate-200 p-3 dark:border-white/10">
                  <AgentGate
                    title="Save or share your case?"
                    description="Bundle your evidence, send a family update, or save locally."
                    folderColor="#14b8a6"
                    accentColor="#0f766e"
                    secondaryLabel="Save now"
                    onSecondary={handleSaveCaseToHistory}
                    options={[
                      {
                        id: 'package',
                        label: 'Package',
                        icon: <PackageCheck className="h-3.5 w-3.5 shrink-0" />,
                        actionLabel:
                          copiedTarget === 'package' ? 'Package copied!' : 'Complete Package',
                        settledTitle: 'Package copied',
                        settledDescription: 'All details, references, and log are ready to paste.',
                        onConfirm: () =>
                          void handleCopyText(
                            buildCompletePackageText({
                              evidence: state.evidence,
                              screenshot: state.screenshot,
                              checklistDone: doneCount,
                              checklistTotal: LOCKDOWN_ITEMS.length,
                              ackNumber: state.ackNumber,
                              bankTicketId: state.bankTicketId,
                              actionLog: state.actionLog ?? [],
                            }),
                            'package'
                          ),
                      },
                      {
                        id: 'family',
                        label: 'Family',
                        icon: <Users className="h-3.5 w-3.5 shrink-0" />,
                        actionLabel: copiedTarget === 'family' ? 'Family copied!' : 'Family Mode',
                        settledTitle: 'Family update ready',
                        settledDescription: 'Share the calm summary with someone you trust.',
                        onConfirm: () => void handleShareFamily(),
                      },
                      {
                        id: 'save',
                        label: 'Save',
                        icon: <Save className="h-3.5 w-3.5 shrink-0" />,
                        actionLabel: 'Save case',
                        settledTitle: 'Case saved on device',
                        settledDescription: 'Stored in your Case History for quick follow-up.',
                        onConfirm: handleSaveCaseToHistory,
                      },
                    ]}
                  />
                </div>
              </details>
            </div>

            {!showAllSteps && (
              <div className="no-print mt-6 flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => scrollToStep('gh-step-2')}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
                >
                  ← Back: Proof
                </button>
                <button
                  type="button"
                  onClick={() => scrollToStep('gh-step-4')}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-extrabold text-white transition hover:bg-slate-800 active:scale-[0.98] dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
                >
                  Next: Lock down →
                </button>
              </div>
            )}
          </section>

          {/* Auto Time-Stamped Action Log (collapsible) */}
          <details
            className={[
              'group rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-white/10 dark:bg-[#111827]',
              !showAllSteps && activeStep !== 'gh-step-3' ? 'hidden' : '',
            ].join(' ')}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-5 py-4">
              <span className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Clock className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                <span>Session Action Log</span>
              </span>
              <span className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span>{(state.actionLog ?? []).length} events</span>
                <span className="transition group-open:rotate-180">▾</span>
              </span>
            </summary>
            <div className="border-t border-slate-200 px-5 pt-3 pb-4 dark:border-white/10">
              <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {(state.actionLog ?? []).map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs dark:border-white/5 dark:bg-white/5"
                >
                  <span className="text-slate-800 dark:text-slate-200">{entry.label}</span>
                  <span className="shrink-0 font-mono text-[10.5px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    {new Date(entry.at).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                      hour12: false,
                    })}
                  </span>
                </li>
              ))}
            </ul>
            </div>
          </details>

          {/* Local Case History (shown in Report step or Show all) */}
          {caseHistory.length > 0 && (
            <section
              className={[
                'no-print rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#111827]',
                !showAllSteps && activeStep !== 'gh-step-3' ? 'hidden' : '',
              ].join(' ')}
            >
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <History className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                  <span>Saved Case History (on device)</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setCaseHistory([])}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
                >
                  Clear
                </button>
              </div>
              <ul className="space-y-2">
                {caseHistory.map((rec) => (
                  <li
                    key={rec.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {formatCurrencyInr(rec.evidence.amount)} · {rec.evidence.bank || 'Bank'}
                      </p>
                      <p className="mt-0.5 font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                        UTR: {rec.evidence.utr || '—'} ·{' '}
                        {new Date(rec.savedAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleReopenCase(rec)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-800 hover:bg-slate-100 dark:border-white/15 dark:bg-white/10 dark:text-white"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(build1930CallScript(rec.evidence), 'summary')
                        }
                        className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                      >
                        Copy
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Section 4: Lockdown checklist (desktop & mobile) */}
          <section
            id="gh-step-4"
            className={[
              'scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#111827] sm:p-6',
              !showAllSteps && activeStep !== 'gh-step-4' ? 'hidden' : '',
            ].join(' ')}
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                4. Lock everything down
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold tabular-nums text-slate-800 dark:bg-white/10 dark:text-slate-200">
                {doneCount} of {LOCKDOWN_ITEMS.length} done
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-teal-600 transition-all duration-300"
                style={{ width: `${(doneCount / LOCKDOWN_ITEMS.length) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-400">
              {progressMessage}
            </p>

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
                          ? 'border-teal-200 bg-teal-50/70 dark:border-teal-500/30 dark:bg-teal-500/10'
                          : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-white/5',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition',
                          checked
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-300 bg-white dark:border-white/20 dark:bg-transparent',
                        ].join(' ')}
                      >
                        {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={[
                            'text-xs font-bold',
                            checked
                              ? 'text-teal-900 line-through decoration-teal-700 decoration-2 dark:text-teal-200 dark:decoration-teal-200'
                              : 'text-slate-900 dark:text-white',
                          ].join(' ')}
                        >
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                          {item.detail}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
            {!showAllSteps && (
              <div className="no-print mt-6 flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => scrollToStep('gh-step-3')}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
                >
                  ← Back: Report
                </button>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {doneCount === LOCKDOWN_ITEMS.length ? 'All steps done!' : 'Keep checking off steps'}
                </span>
              </div>
            )}
          </section>

          <Link
            to="/blast-radius"
            className="no-print flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-800 shadow-xs transition hover:bg-slate-50 active:scale-[0.99] dark:border-white/10 dark:bg-[#111827] dark:text-white dark:hover:bg-white/10"
          >
            <div className="flex items-center gap-3">
              <Radar className="h-5 w-5 text-slate-600 dark:text-slate-300" />
              <div>
                <p className="text-sm font-bold">What’s on your phone?</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select what you use. We will tell you what to lock first.
                </p>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
          </Link>
        </div>
      </main>

      {/* Guided On-Call Mode Full-Screen High-Contrast Overlay */}
      {onCallOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="On-Call Reading Mode"
          className="fixed inset-0 z-50 flex flex-col bg-[#0B0F17] p-5 text-white sm:p-8"
        >
          <div className="mx-auto flex w-full max-w-2xl items-center justify-between border-b border-white/15 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="h-3 w-3 rounded-full bg-red-500 animate-pulse-soft" />
              <span className="text-sm font-extrabold uppercase tracking-wider text-red-400">
                On-Call Reading Mode · 1930
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOnCallOpen(false)}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 text-xs font-bold text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
              <span>Close</span>
            </button>
          </div>

          <div className="mx-auto mt-6 flex w-full max-w-2xl flex-1 flex-col gap-4 overflow-y-auto pb-8">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Read these details clearly to the operator:
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                <p className="text-xs font-bold uppercase text-slate-400">Amount Lost</p>
                <p className="mt-1 font-mono text-3xl font-extrabold text-amber-400">
                  {formatCurrencyInr(state.evidence.amount)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                <p className="text-xs font-bold uppercase text-slate-400">Your Bank</p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {state.evidence.bank || '—'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4 sm:col-span-2">
                <p className="text-xs font-bold uppercase text-slate-400">UTR / Transaction ID</p>
                <p className="mt-1 break-all font-mono text-3xl font-extrabold tracking-wider text-white">
                  {state.evidence.utr || '—'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4 sm:col-span-2">
                <p className="text-xs font-bold uppercase text-slate-400">Paid to (UPI ID)</p>
                <p className="mt-1 break-all font-mono text-2xl font-bold text-sky-300">
                  {state.evidence.beneficiaryUpi || '—'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4 sm:col-span-2">
                <p className="text-xs font-bold uppercase text-slate-400">Date & Time</p>
                <p className="mt-1 text-xl font-bold text-white">
                  {formatReadableDateTime(state.evidence.dateTime)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
              <label
                htmlFor="oncall-ack"
                className="block text-xs font-bold uppercase text-emerald-400"
              >
                Write down your 1930 Complaint / Ack Number here:
              </label>
              <input
                id="oncall-ack"
                type="text"
                value={state.ackNumber ?? ''}
                onChange={(e) => setState((prev) => ({ ...prev, ackNumber: e.target.value }))}
                placeholder="Type number given on the call…"
                className="mt-2 min-h-[54px] w-full rounded-xl border border-white/20 bg-[#0B0F17] px-4 font-mono text-xl font-bold text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleCopyText(callSummary, 'summary')}
                className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-white px-4 text-sm font-extrabold text-slate-900"
              >
                <ClipboardCopy className="h-4 w-4" />
                <span>{copiedTarget === 'summary' ? 'Copied!' : 'Copy full script'}</span>
              </button>
              <a
                href="tel:1930"
                className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 text-sm font-extrabold text-white"
              >
                <PhoneCall className="h-4 w-4" />
                <span>Dial 1930</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
