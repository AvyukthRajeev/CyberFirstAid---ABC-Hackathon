import type { ActionLogEntry, GoldenHourEvidence, UploadedScreenshot } from '../types/incident';
import {
  build1930CallScript,
  formatCurrencyInr,
  formatReadableDateTime,
} from './reportBuilder';

export function buildBankFreezeRequest(evidence: GoldenHourEvidence): string {
  const bank = evidence.bank || 'my bank';
  const amount = formatCurrencyInr(evidence.amount);
  const utr = evidence.utr || '[UTR / Txn ID]';
  const upi = evidence.beneficiaryUpi || '[Beneficiary UPI ID]';
  const when = formatReadableDateTime(evidence.dateTime);

  return `Subject: URGENT — Fraudulent UPI Transaction Freeze Request (UTR: ${utr})

Dear ${bank} Fraud / Nodal Team,

I am reporting an unauthorized/fraudulent UPI transaction of ${amount} made on ${when}.
- UTR / Transaction ID: ${utr}
- Beneficiary UPI ID: ${upi}
- Bank: ${bank}

Please immediately place a hold/lien request on the beneficiary account, temporarily block my UPI/mobile banking channels if needed, and share my formal complaint reference number for escalation to 1930 / cybercrime.gov.in.`;
}

export function buildFamilyShareSummary(
  evidence: GoldenHourEvidence,
  ackNumber?: string,
  bankTicketId?: string
): string {
  const lines = [
    'CyberFirstAid — Family Support Update',
    `I’m dealing with a cyber/UPI fraud incident (${formatCurrencyInr(evidence.amount)}).`,
    '',
    'Case Details:',
    `• Bank: ${evidence.bank || 'Not entered'}`,
    `• UTR / Txn ID: ${evidence.utr || 'Not entered'}`,
    `• Time: ${formatReadableDateTime(evidence.dateTime)}`,
    ackNumber ? `• 1930 / Portal Ack #: ${ackNumber}` : '• 1930 / Portal Ack #: Pending',
    bankTicketId ? `• Bank Ticket ID: ${bankTicketId}` : '',
    '',
    'How you can help right now:',
    '1. Stay on a call or sit with me while I finish reporting.',
    '2. Help me call 1930 or my bank from another phone if lines are busy.',
    '3. Keep a screenshot copy of this message safe.',
  ].filter(Boolean);

  return lines.join('\n');
}

export function buildCompletePackageText(params: {
  evidence: GoldenHourEvidence;
  screenshot: UploadedScreenshot | null;
  checklistDone: number;
  checklistTotal: number;
  ackNumber?: string;
  bankTicketId?: string;
  actionLog: ActionLogEntry[];
}): string {
  const {
    evidence,
    screenshot,
    checklistDone,
    checklistTotal,
    ackNumber,
    bankTicketId,
    actionLog,
  } = params;

  const logLines =
    actionLog.length > 0
      ? actionLog.map(
          (entry) =>
            `- [${new Date(entry.at).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false,
            })}] ${entry.label}`
        )
      : ['- No actions logged yet'];

  return [
    '================================================',
    'CYBERFIRSTAID — COMPLETE GOLDEN HOUR PACKAGE',
    '================================================',
    'We do not replace 1930 or cybercrime.gov.in.',
    'We get the victim’s case to them faster and more accurately,',
    'protect the evidence, and handle lockdown and follow-up.',
    '',
    `Generated: ${new Date().toLocaleString('en-IN')}`,
    evidence.isSampleData
      ? 'NOTICE: Contains sample data — replace with real transaction before filing.'
      : '',
    '',
    '1. COMPLAINT SUMMARY (FOR 1930 / CYBERCRIME.GOV.IN)',
    '---------------------------------------------------',
    build1930CallScript(evidence),
    '',
    '2. TRANSACTION DETAILS',
    '----------------------',
    `Amount Lost       : ${formatCurrencyInr(evidence.amount)}`,
    `UTR / Txn ID      : ${evidence.utr || 'Not provided'}`,
    `Beneficiary UPI ID: ${evidence.beneficiaryUpi || 'Not provided'}`,
    `Bank              : ${evidence.bank || 'Not provided'}`,
    `Date & Time       : ${formatReadableDateTime(evidence.dateTime)}`,
    `1930 Ack #        : ${ackNumber || 'Pending'}`,
    `Bank Ticket ID    : ${bankTicketId || 'Pending'}`,
    '',
    '3. EVIDENCE INTEGRITY',
    '---------------------',
    screenshot
      ? `File              : ${screenshot.name} (${Math.max(1, Math.round(screenshot.sizeBytes / 1024))} KB)`
      : 'File              : Not uploaded yet',
    screenshot?.sha256Hash
      ? `SHA-256 Hash      : ${screenshot.sha256Hash}`
      : 'SHA-256 Hash      : Pending upload',
    '',
    '4. LOCKDOWN PROGRESS',
    '--------------------',
    `Completed         : ${checklistDone} of ${checklistTotal} steps`,
    '',
    '5. BANK FREEZE REQUEST',
    '----------------------',
    buildBankFreezeRequest(evidence),
    '',
    '6. SESSION ACTION LOG',
    '---------------------',
    ...logLines,
  ]
    .filter((line, idx) => !(idx === 8 && line === ''))
    .join('\n');
}
