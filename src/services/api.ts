/**
 * Frontend service layer.
 * Scam X-Ray calls the live serverless endpoint POST /api/scan with client-side
 * PII masking and falls back to a labelled sample result if unavailable.
 */
import type {
  GoldenHourEvidence,
  ParsedSmsResult,
  ScamAnalysisResult,
} from '../types/incident';
import { parseTransactionSms } from '../utils/smsParser';
import { analyzeScamInput } from '../utils/scamAnalyzer';
import { maskSensitiveData } from '../utils/maskPii';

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

export async function runScamXRay(
  input: string,
  inputType: 'message' | 'url' | 'screenshot'
): Promise<ScamAnalysisResult> {
  const trimmed = input.trim().slice(0, 3000);
  const safePayload = maskSensitiveData(trimmed);
  try {
    const res = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: safePayload }),
    });
    if (res.ok) {
      const data = (await res.json()) as BackendScanResponse;
      if (data && typeof data.risk === 'string' && Array.isArray(data.flags)) {
        return mapBackendScanToResult(data, safePayload, inputType);
      }
    }
  } catch {
    // Fall back to local heuristic analysis if /api/scan is unreachable (e.g. plain Vite dev server)
  }
  const fallback = analyzeScamInput(trimmed, inputType);
  return {
    ...fallback,
    analyzedText: safePayload,
    source: 'sample-fallback',
  };
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function sendChatMessage(
  messages: ChatMessage[],
  language: 'en' | 'hi' | 'kn' | 'ne' = 'en'
): Promise<string> {
  const safeMessages = messages.slice(-6).map((msg) => ({
    role: msg.role,
    content:
      msg.role === 'user'
        ? maskSensitiveData(msg.content.trim().slice(0, 800))
        : msg.content.trim().slice(0, 400),
  }));

  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: safeMessages, language }),
  });

  let data: { reply?: string; error?: string } | null = null;
  try {
    data = (await res.json()) as { reply?: string; error?: string };
  } catch {
    // Ignore JSON parse error
  }

  if (!res.ok || !data?.reply) {
    throw new Error(data?.error || 'Could not reach the assistant right now.');
  }

  return data.reply;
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
