/**
 * Frontend service layer.
 * Currently uses client-side parsing / mock demo responses so the UI works
 * completely standalone. When the backend in /api is ready, replace the
 * function bodies below with fetch('/api/...') calls without touching pages.
 */
import type {
  GoldenHourEvidence,
  ParsedSmsResult,
  ScamAnalysisResult,
} from '../types/incident';
import { parseTransactionSms } from '../utils/smsParser';
import { analyzeScamInput } from '../utils/scamAnalyzer';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const IS_BACKEND_CONNECTED = true;

interface BackendScanResponse {
  risk: 'high' | 'suspicious' | 'no_red_flags';
  scam_type: string;
  flags: { quote: string; why: string }[];
  next_action: string;
}

function mapBackendScanToResult(
  data: BackendScanResponse,
  input: string,
  inputType: 'message' | 'url' | 'screenshot'
): ScamAnalysisResult {
  const levelMap: Record<BackendScanResponse['risk'], 'high' | 'suspicious' | 'low'> = {
    high: 'high',
    suspicious: 'suspicious',
    no_red_flags: 'low',
  };
  const scoreMap: Record<BackendScanResponse['risk'], number> = {
    high: 88,
    suspicious: 55,
    no_red_flags: 12,
  };
  const defaultVerdictMap: Record<BackendScanResponse['risk'], string> = {
    high: 'High',
    suspicious: 'Medium',
    no_red_flags: 'No known red flags',
  };

  const level = levelMap[data.risk] ?? 'suspicious';
  const verdict = data.scam_type
    ? `${level === 'high' ? 'High' : level === 'suspicious' ? 'Medium' : 'No known red flags'} — ${data.scam_type}`
    : defaultVerdictMap[data.risk] ?? 'Medium';

  const mappedFlags =
    data.flags.length > 0
      ? data.flags.map((f) => ({
          label: f.quote,
          detail: f.why,
          severity: (data.risk === 'high' ? 'critical' : 'warn') as 'critical' | 'warn',
        }))
      : [
          {
            label: 'No known red flags in this text',
            detail: 'Still verify directly using an official app or number before acting.',
            severity: 'safe' as const,
          },
        ];

  return {
    id: `scan-${Date.now()}`,
    createdAt: Date.now(),
    inputType,
    snippet: input.trim().slice(0, 140),
    analyzedText: input.trim(),
    scamType: data.scam_type || undefined,
    score: scoreMap[data.risk] ?? 55,
    level,
    verdict,
    summary: data.next_action,
    flags: mappedFlags,
    nextSteps: [data.next_action],
    source: inputType === 'screenshot' ? 'demo-ocr' : 'ai-scan',
  };
}

export async function parseSmsMessage(rawSms: string): Promise<ParsedSmsResult> {
  await delay(550);
  return parseTransactionSms(rawSms);
}

export async function simulateScreenshotOcr(
  fileName: string
): Promise<{ utr: string; amount: string; beneficiaryUpi: string; summary: string }> {
  await delay(1100);
  return {
    utr: '436218904512',
    amount: '14500',
    beneficiaryUpi: 'refund.helpdesk99@ybl',
    summary: `Demo preview from "${fileName}": real OCR extraction connects when the backend API is live.`,
  };
}

export async function runScamXRay(
  input: string,
  inputType: 'message' | 'url' | 'screenshot'
): Promise<ScamAnalysisResult> {
  const trimmed = input.trim().slice(0, 3000);
  try {
    const res = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: trimmed }),
    });
    if (res.ok) {
      const data = (await res.json()) as BackendScanResponse;
      if (data && typeof data.risk === 'string' && Array.isArray(data.flags)) {
        return mapBackendScanToResult(data, trimmed, inputType);
      }
    }
  } catch {
    // Fall back to local heuristic analysis if /api/scan is unreachable (e.g. plain Vite dev server)
  }
  const fallback = analyzeScamInput(trimmed, inputType);
  return {
    ...fallback,
    analyzedText: trimmed,
    source: 'sample-fallback',
  };
}

export async function submitGoldenHourCaseDraft(
  evidence: GoldenHourEvidence
): Promise<{ referenceId: string; mode: 'local-draft' }> {
  await delay(700);
  const suffix = (evidence.utr || `${Date.now()}`).slice(-4).toUpperCase();
  return {
    referenceId: `CFA-DRAFT-${suffix}`,
    mode: 'local-draft',
  };
}
