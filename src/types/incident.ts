export type PaymentApp = 'Google Pay' | 'PhonePe' | 'Paytm' | 'BHIM' | 'Amazon Pay' | 'Bank App' | 'Other';

export interface GoldenHourEvidence {
  amount: string;
  utr: string;
  beneficiaryUpi: string;
  bank: string;
  dateTime: string;
  paymentApp: PaymentApp;
  scammerContact: string;
  notes: string;
  isSampleData: boolean;
}

export interface UploadedScreenshot {
  name: string;
  sizeBytes: number;
  type: string;
  dataUrl: string | null;
  uploadedAt: number;
  sha256Hash?: string;
  ocrSimulated?: boolean;
  ocrSummary?: string;
}

export interface ActionLogEntry {
  id: string;
  at: number;
  label: string;
}

export interface SavedCaseRecord {
  id: string;
  savedAt: number;
  evidence: GoldenHourEvidence;
  checklist: Record<string, boolean>;
  ackNumber?: string;
  bankTicketId?: string;
  sha256Hash?: string;
  screenshotName?: string;
  actionLog: ActionLogEntry[];
}

export interface GoldenHourState {
  startedAt: number;
  evidence: GoldenHourEvidence;
  checklist: Record<string, boolean>;
  smsRaw: string;
  screenshot: UploadedScreenshot | null;
  caseSavedAt: number | null;
  ackNumber?: string;
  bankTicketId?: string;
  actionLog?: ActionLogEntry[];
}

export interface ParsedSmsResult {
  amount?: string;
  utr?: string;
  beneficiaryUpi?: string;
  bank?: string;
  dateTime?: string;
  paymentApp?: PaymentApp;
  matchedFields: string[];
  missingFields: string[];
}

export type PanicModeType = 'lost-phone' | 'account-hacked' | 'threatening';

export interface PanicStep {
  id: string;
  title: string;
  detail: string;
  priority: 'critical' | 'high' | 'standard';
  actionLabel?: string;
  actionHref?: string;
  actionExternal?: boolean;
  tip?: string;
}

export type RiskLevel = 'low' | 'suspicious' | 'high';

export interface ScamFlag {
  label: string;
  detail: string;
  severity: 'warn' | 'critical' | 'safe';
}

export interface ScamAnalysisResult {
  id: string;
  createdAt: number;
  inputType: 'message' | 'url' | 'screenshot';
  snippet: string;
  analyzedText: string;
  scamType?: string;
  score: number;
  level: RiskLevel;
  verdict: string;
  summary: string;
  flags: ScamFlag[];
  nextSteps: string[];
  source: 'sample-fallback' | 'demo-ocr' | 'ai-scan';
}

export type TriageAnswer = 'yes' | 'no' | 'unsure';

export interface BlastRadiusAnswers {
  sharedOtp: TriageAnswer | null;
  enteredUpiPin: TriageAnswer | null;
  installedRemoteApp: TriageAnswer | null;
  clickedPhishingLink: TriageAnswer | null;
  sharedKycDocs: TriageAnswer | null;
  reusedPassword: TriageAnswer | null;
}

export interface ExposureDomain {
  id: 'money' | 'identity' | 'accounts' | 'device';
  title: string;
  level: RiskLevel;
  headline: string;
  explanation: string;
  actions: { id: string; text: string; route?: string; routeLabel?: string }[];
}

export interface BlastRadiusReport {
  overallLevel: RiskLevel;
  overallScore: number;
  summary: string;
  domains: ExposureDomain[];
  calculatedAt: number;
}
