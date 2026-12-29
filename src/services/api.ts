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

export const IS_BACKEND_CONNECTED = false;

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
  await delay(950);
  return analyzeScamInput(input, inputType);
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
