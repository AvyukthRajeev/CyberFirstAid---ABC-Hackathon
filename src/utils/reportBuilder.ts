import type { GoldenHourEvidence, UploadedScreenshot } from '../types/incident';

export function formatCurrencyInr(amount: string): string {
  const num = Number(amount.replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) return 'Not provided';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatPlainAmount(amount: string): string {
  const num = Number(amount.replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) return '[amount]';
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatReadableDateTime(isoLocal: string): string {
  if (!isoLocal) return 'Not provided';
  const d = new Date(isoLocal);
  if (Number.isNaN(d.getTime())) return isoLocal;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function build1930CallScript(evidence: GoldenHourEvidence): string {
  const amount = formatPlainAmount(evidence.amount);
  const upiId = evidence.beneficiaryUpi.trim() || '[UPI ID]';
  const dateTime = evidence.dateTime ? formatReadableDateTime(evidence.dateTime) : '[date & time]';
  const utr = evidence.utr.trim() || '[UTR]';
  const bank = evidence.bank.trim() || '[bank]';

  return `I want to report a UPI fraud. I paid ₹${amount} to ${upiId} on ${dateTime}. UTR: ${utr}. My bank is ${bank}. Please help freeze the money and give me a complaint number.`;
}

export function buildEvidenceReportText(
  evidence: GoldenHourEvidence,
  screenshot: UploadedScreenshot | null
): string {
  const lines = [
    'CYBERFIRSTAID — GOLDEN HOUR INCIDENT REPORT',
    '===========================================',
    `Generated: ${new Date().toLocaleString('en-IN')}`,
  ];

  if (evidence.isSampleData) {
    lines.push('NOTICE: Contains sample placeholder data. Replace before filing.');
  }

  lines.push(
    '',
    'READ THIS OUT ON THE CALL',
    '-------------------------',
    build1930CallScript(evidence),
    '',
    'TRANSACTION DETAILS',
    '-------------------',
    `Amount (₹)         : ${formatCurrencyInr(evidence.amount)}`,
    `UTR / Transaction  : ${evidence.utr || 'Not provided'}`,
    `Paid to (UPI ID)   : ${evidence.beneficiaryUpi || 'Not provided'}`,
    `Your bank          : ${evidence.bank || 'Not provided'}`,
    `Date and time      : ${formatReadableDateTime(evidence.dateTime)}`,
    `Evidence File      : ${screenshot ? `${screenshot.name} (${Math.max(1, Math.round(screenshot.sizeBytes / 1024))} KB)` : 'None attached yet'}`
  );

  if (screenshot?.sha256Hash) {
    lines.push(`SHA-256 Fingerprint: ${screenshot.sha256Hash}`);
  }

  lines.push(
    '',
    'OFFICIAL CHANNELS',
    '-----------------',
    '- National Cyber Crime Helpline : 1930',
    '- Portal                        : https://cybercrime.gov.in'
  );

  return lines.join('\n');
}
