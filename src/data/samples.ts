import type { GoldenHourEvidence } from '../types/incident';

export function getSampleDateTimeLocal(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - 12);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
}

export function createSampleEvidence(): GoldenHourEvidence {
  return {
    amount: '14500',
    utr: '436218904512',
    beneficiaryUpi: 'refund.helpdesk99@ybl',
    bank: 'HDFC Bank',
    dateTime: getSampleDateTimeLocal(),
    paymentApp: 'PhonePe',
    scammerContact: '+91 98XXX X4321',
    notes: 'Caller posed as electricity board support and asked for a small verification transfer.',
    isSampleData: true,
  };
}

export function createEmptyEvidence(): GoldenHourEvidence {
  return {
    amount: '',
    utr: '',
    beneficiaryUpi: '',
    bank: '',
    dateTime: '',
    paymentApp: 'PhonePe',
    scammerContact: '',
    notes: '',
    isSampleData: false,
  };
}

export const SAMPLE_SMS_DEBIT =
  'Sent Rs.14,500.00 from HDFC Bank A/C **4821 to refund.helpdesk99@ybl on 29-12-26 11:28. UPI Ref No 436218904512. Not you? Call 18002586161.';

export const SAMPLE_SCAM_MESSAGES = [
  {
    label: 'KYC Expiry',
    type: 'message' as const,
    content:
      'URGENT: Your SBI YONO account KYC expires TODAY at 5 PM. Your account will be blocked. Update immediately at http://sbi-kyc-verify-now.xyz/login and share OTP sent to your phone.',
  },
  {
    label: 'Electricity Bill',
    type: 'message' as const,
    content:
      'Dear customer, your electricity power will be disconnected tonight at 9:30 PM because previous month bill was not updated. Immediately call Mr. Sharma at 9876500123 and install QuickSupport app.',
  },
  {
    label: 'UPI Refund Trap',
    type: 'message' as const,
    content:
      'Congratulations! Your refund of Rs. 4,999 is approved. Open PhonePe/GPay and enter your UPI PIN on the collect request from cashback.verify@okaxis to receive the amount instantly.',
  },
  {
    label: 'Safe Alert',
    type: 'message' as const,
    content:
      'Your HDFC Bank A/c XX4821 is debited with INR 350.00 on 29-Dec-26. Info: UPI-SWIGGY. Available balance: Rs. 18,420.50. Bank never asks for OTP or UPI PIN.',
  },
];

export const PAYMENT_APPS = [
  'PhonePe',
  'Google Pay',
  'Paytm',
  'BHIM',
  'Amazon Pay',
  'Bank App',
  'Other',
] as const;
