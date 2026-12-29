import type { GoldenHourEvidence } from '../types/incident';

export function createSampleEvidence(): GoldenHourEvidence {
  return {
    amount: '24999',
    utr: '636412345678',
    beneficiaryUpi: 'kycverify.desk@fakebank',
    bank: 'SBI',
    dateTime: '2026-12-29T14:35',
    paymentApp: 'PhonePe',
    scammerContact: '',
    notes: '',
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
  'Rs.24999.00 debited from A/c XX1234 on 29-12-26 14:35 to VPA kycverify.desk@fakebank. UPI Ref 636412345678. -SBI';

export const SAMPLE_SCAM_MESSAGE =
  'Dear customer, your SBI account will be BLOCKED today. Update your KYC at http://sbi-kyc-update.example and share the OTP with our officer.';

export const SAMPLE_SCAM_MESSAGES = [
  {
    label: 'Try a sample',
    type: 'message' as const,
    content: SAMPLE_SCAM_MESSAGE,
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
