import type { GoldenHourEvidence, UploadedScreenshot } from '../types/incident';

export function formatCurrencyInr(amount: string): string {
  const num = Number(amount.replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) return '₹[Amount]';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatReadableDateTime(isoLocal: string): string {
  if (!isoLocal) return '[Date & Time]';
  const d = new Date(isoLocal);
  if (Number.isNaN(d.getTime())) return isoLocal;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function build1930CallScript(evidence: GoldenHourEvidence): string {
  const amount = formatCurrencyInr(evidence.amount);
  const bank = evidence.bank || '[Your Bank]';
  const utr = evidence.utr || '[12-digit UTR]';
  const upi = evidence.beneficiaryUpi || '[Scammer UPI ID]';
  const when = formatReadableDateTime(evidence.dateTime);

  return `Hello, I want to report an unauthorized UPI fraud transaction immediately under the Golden Hour protocol. I lost ${amount} from my ${bank} account via ${evidence.paymentApp} on ${when}. The UTR / reference number is ${utr}, sent to UPI ID ${upi}. Please register my complaint on the National Cyber Crime portal and freeze the beneficiary account.`;
}

export function buildEvidenceReportText(
  evidence: GoldenHourEvidence,
  screenshot: UploadedScreenshot | null
): string {
  const lines = [
    'CYBERFIRSTAID — GOLDEN HOUR INCIDENT REPORT',
    '===========================================',
    `Generated: ${new Date().toLocaleString('en-IN')}`,
    evidence.isSampleData ? 'NOTICE: Contains sample placeholder data. Replace before filing.' : '',
    '',
    'TRANSACTION DETAILS',
    '-------------------',
    `Amount Lost       : ${formatCurrencyInr(evidence.amount)}`,
    `UTR / Ref Number  : ${evidence.utr || 'Not provided'}`,
    `Beneficiary UPI ID: ${evidence.beneficiaryUpi || 'Not provided'}`,
    `Sender Bank       : ${evidence.bank || 'Not provided'}`,
    `Payment App       : ${evidence.paymentApp}`,
    `Date & Time       : ${formatReadableDateTime(evidence.dateTime)}`,
    `Scammer Contact   : ${evidence.scammerContact || 'Not provided'}`,
    `Evidence File     : ${screenshot ? `${screenshot.name} (${Math.round(screenshot.sizeBytes / 1024)} KB)` : 'None attached yet'}`,
    '',
    'INCIDENT SUMMARY',
    '----------------',
    evidence.notes || 'Not provided',
    '',
    '1930 CALL SCRIPT',
    '----------------',
    build1930CallScript(evidence),
    '',
    'OFFICIAL CHANNELS',
    '-----------------',
    '- National Cyber Crime Helpline : 1930 (24x7)',
    '- Official Reporting Portal     : https://cybercrime.gov.in',
    '- Reserve Bank / NPCI Dispute   : File chargeback with your bank',
  ];

  return lines.filter((line, idx) => !(idx === 3 && line === '')).join('\n');
}
