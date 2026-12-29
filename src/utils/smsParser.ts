import { INDIAN_BANKS } from '../data/banks';
import type { ParsedSmsResult, PaymentApp } from '../types/incident';

const MONTH_MAP: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  sept: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

function pad(n: string | number): string {
  return String(n).padStart(2, '0');
}

function normalizeYear(raw: string): string {
  if (raw.length === 4) return raw;
  const num = Number(raw);
  return num >= 70 ? `19${raw}` : `20${raw}`;
}

function extractAmount(text: string): string | undefined {
  const patterns = [
    /(?:rs\.?|inr|₹)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
    /(?:debited|sent|paid|transferred)(?:\s+(?:with|for|by|of))?\s+(?:rs\.?|inr|₹)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
    /([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*(?:rs\.?|inr|rupees)/i,
  ];

  for (const re of patterns) {
    const match = text.match(re);
    if (match?.[1]) {
      const cleaned = match[1].replace(/,/g, '').replace(/\.00$/, '');
      if (Number(cleaned) > 0) return cleaned;
    }
  }
  return undefined;
}

function extractUtr(text: string): string | undefined {
  const labeled = text.match(
    /(?:utr|upi\s*ref(?:\s*no\.?)?|ref(?:\s*no\.?|\s*id|\s*number)?|rrn|txn(?:\s*id)?|transaction\s*id)[\s.:#-]*([0-9]{12}|[a-z0-9]{10,18})/i
  );
  if (labeled?.[1]) return labeled[1].toUpperCase();

  // Fallback: standalone 12-digit UPI reference number (avoid phone numbers starting with 6-9 of length 10)
  const twelveDigit = text.match(/\b(\d{12})\b/);
  if (twelveDigit?.[1]) return twelveDigit[1];

  return undefined;
}

function extractUpiId(text: string): string | undefined {
  const matches = text.match(/[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,20}/g);
  if (!matches) return undefined;
  // Filter out likely email domains
  const nonEmail = matches.find(
    (m) => !/\.(com|in|org|net|co|gov|edu)$/i.test(m) && !/@(gmail|yahoo|outlook|hotmail)/i.test(m)
  );
  return nonEmail;
}

function extractBank(text: string): string | undefined {
  const lower = text.toLowerCase();
  const matched = INDIAN_BANKS.find(
    (bank) => bank.keywords.length > 0 && bank.keywords.some((kw) => lower.includes(kw))
  );
  return matched?.name;
}

function extractPaymentApp(text: string): PaymentApp | undefined {
  const lower = text.toLowerCase();
  if (lower.includes('phonepe')) return 'PhonePe';
  if (lower.includes('google pay') || lower.includes('gpay')) return 'Google Pay';
  if (lower.includes('paytm')) return 'Paytm';
  if (lower.includes('bhim')) return 'BHIM';
  if (lower.includes('amazon pay')) return 'Amazon Pay';
  return undefined;
}

function extractDateTime(text: string): string | undefined {
  const timeMatch = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?:\s*(am|pm))?\b/i);
  if (!timeMatch) {
    // Avoid inventing a fake 12:00 timestamp when the SMS doesn't include a time.
    return undefined;
  }
  let h = Number(timeMatch[1]);
  const meridiem = timeMatch[3]?.toLowerCase();
  if (meridiem === 'pm' && h < 12) h += 12;
  if (meridiem === 'am' && h === 12) h = 0;
  const hour = pad(h);
  const minute = timeMatch[2];

  // Pattern: dd-MMM-yy, dd MMM yyyy, or SBI-style ddMMMyy
  const namedMonth = text.match(/\b(\d{1,2})[-/\s]?([a-zA-Z]{3,4})[-/\s]?(\d{2,4})\b/);
  if (namedMonth) {
    const mon = MONTH_MAP[namedMonth[2].toLowerCase()];
    if (mon) {
      return `${normalizeYear(namedMonth[3])}-${mon}-${pad(namedMonth[1])}T${hour}:${minute}`;
    }
  }

  // Pattern: dd-mm-yy or dd/mm/yyyy
  const numericDate = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
  if (numericDate) {
    const day = Number(numericDate[1]);
    const month = Number(numericDate[2]);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return `${normalizeYear(numericDate[3])}-${pad(month)}-${pad(day)}T${hour}:${minute}`;
    }
  }

  // If only time matched, attach today's date
  if (timeMatch) {
    const now = new Date();
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${hour}:${minute}`;
  }

  return undefined;
}

export function parseTransactionSms(raw: string): ParsedSmsResult {
  const text = raw.trim();
  const amount = extractAmount(text);
  const utr = extractUtr(text);
  const beneficiaryUpi = extractUpiId(text);
  const bank = extractBank(text);
  const dateTime = extractDateTime(text);
  const paymentApp = extractPaymentApp(text);

  const matchedFields: string[] = [];
  const missingFields: string[] = [];

  if (amount) matchedFields.push('Amount');
  else missingFields.push('Amount');

  if (utr) matchedFields.push('UTR / Ref No.');
  else missingFields.push('UTR / Ref No.');

  if (beneficiaryUpi) matchedFields.push('Beneficiary UPI ID');
  else missingFields.push('Beneficiary UPI ID');

  if (bank) matchedFields.push('Bank');
  else missingFields.push('Bank');

  if (dateTime) matchedFields.push('Date & Time');
  else missingFields.push('Date & Time');

  if (paymentApp) matchedFields.push('Payment App');

  return {
    amount,
    utr,
    beneficiaryUpi,
    bank,
    dateTime,
    paymentApp,
    matchedFields,
    missingFields,
  };
}
