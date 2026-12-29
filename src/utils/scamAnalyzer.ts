import type { RiskLevel, ScamAnalysisResult, ScamFlag } from '../types/incident';

const RULES: {
  label: string;
  detail: string;
  weight: number;
  severity: 'warn' | 'critical';
  pattern: RegExp;
}[] = [
  {
    label: 'Asks for OTP, PIN, or CVV',
    detail: 'Real banks, UPI apps, and government agencies never ask you to share an OTP, UPI PIN, or card CVV.',
    weight: 42,
    severity: 'critical',
    pattern: /\b(share|send|enter|tell|provide|verify)\b.{0,35}\b(otp|upi\s*pin|pin|cvv|mpin|password)\b|\b(otp|upi\s*pin|cvv)\b.{0,20}\b(receive|refund|claim|unlock)\b/i,
  },
  {
    label: 'Remote access app trap',
    detail: 'Scammers use apps like AnyDesk, TeamViewer, or QuickSupport to watch your screen and drain accounts.',
    weight: 45,
    severity: 'critical',
    pattern: /\b(anydesk|teamviewer|quicksupport|rustdesk|ammyy|screen\s*share|apk)\b/i,
  },
  {
    label: 'UPI PIN to "receive" money',
    detail: 'You NEVER need to enter your UPI PIN to receive a refund, cashback, or payment. PIN is only for sending money.',
    weight: 40,
    severity: 'critical',
    pattern: /(collect\s*request|cashback|refund|prize).{0,60}(pin|approve|pay|accept)/i,
  },
  {
    label: 'Account block / KYC threat',
    detail: 'Threats that your bank account, SIM, or electricity will be cut off today are classic panic tactics.',
    weight: 28,
    severity: 'warn',
    pattern: /\b(kyc|account\s*(will\s*be|is)\s*blocked|suspended|deactivated|disconnected|power\s*(will\s*be\s*)?cut|electricity\s*bill|sim\s*block|pan\s*update)\b/i,
  },
  {
    label: 'Artificial urgency / countdown',
    detail: 'Pushing you to act "immediately", "today", or "within 30 minutes" stops you from double-checking.',
    weight: 18,
    severity: 'warn',
    pattern: /\b(urgent|immediately|right\s*now|today\s*at|tonight|within\s*\d+\s*(min|hour)|last\s*warning|final\s*notice|expires?\s*today)\b/i,
  },
  {
    label: 'Suspicious shortened or lookalike URL',
    detail: 'Unofficial domains (.xyz, .top, .click, bit.ly, tinyurl) or misspelled bank names are common phishing links.',
    weight: 30,
    severity: 'critical',
    pattern: /(https?:\/\/)?([a-z0-9-]+\.)*(xyz|top|click|live|online|info|shop|tk|ml|ga|cf|cc)\b|bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|sbi-kyc|hdfc-verify|icici-update|npci-refund/i,
  },
  {
    label: 'Unverified personal mobile number',
    detail: 'Utilities and banks route complaints through official 1800/short codes, not random 10-digit mobile numbers.',
    weight: 20,
    severity: 'warn',
    pattern: /(call|contact|whatsapp|mr\.|officer|helpdesk).{0,25}(\+91[\s-]?)?[6-9]\d{9}\b/i,
  },
  {
    label: 'Prize, lottery, or too-good-to-be-true reward',
    detail: 'Unexpected cashbacks, job offers, or lottery winnings are frequent entry points to advance-fee scams.',
    weight: 22,
    severity: 'warn',
    pattern: /\b(congratulations|winner|lottery|lucky\s*draw|guaranteed\s*return|part[\s-]*time\s*job|daily\s*income|earn\s*₹?\d{3,})\b/i,
  },
  {
    label: 'Insecure HTTP link',
    detail: 'The link does not use HTTPS encryption — avoid entering any credentials or payment details.',
    weight: 16,
    severity: 'warn',
    pattern: /\bhttp:\/\/[^\s]+/i,
  },
];

export function analyzeScamInput(
  input: string,
  inputType: 'message' | 'url' | 'screenshot'
): ScamAnalysisResult {
  const text = input.trim();
  const flags: ScamFlag[] = [];
  let rawScore = 0;

  for (const rule of RULES) {
    if (rule.pattern.test(text)) {
      rawScore += rule.weight;
      flags.push({
        label: rule.label,
        detail: rule.detail,
        severity: rule.severity,
      });
    }
  }

  // Positive safety indicators
  if (/never asks for otp|do not share otp/i.test(text)) {
    rawScore -= 18;
    flags.push({
      label: 'Contains standard bank safety disclaimer',
      detail: 'Legitimate bank alerts remind you never to share OTP or PIN.',
      severity: 'safe',
    });
  }

  if (inputType === 'url' && /^https:\/\/([a-z0-9-]+\.)*(gov\.in|nic\.in|sbi\.co\.in|hdfcbank\.com|icicibank\.com|axisbank\.com|npci\.org\.in)(\/|$)/i.test(text)) {
    rawScore -= 30;
    flags.push({
      label: 'Matches an official Indian domain',
      detail: 'Always double-check spelling character by character in your browser bar.',
      severity: 'safe',
    });
  }

  if (flags.length === 0) {
    flags.push({
      label: 'No known red flags found',
      detail: 'Still verify directly using an official app or number printed on your card before sending money.',
      severity: 'safe',
    });
  }

  const score = Math.max(4, Math.min(99, rawScore === 0 ? 12 : rawScore));

  let level: RiskLevel = 'low';
  let verdict = 'No known red flags';
  let summary = 'No major scam signatures showed up in our local check. Stay cautious with unexpected requests.';
  let nextSteps = [
    'Confirm the sender directly through your official bank app or statement.',
    'Never share an OTP, UPI PIN, or click unknown links just to be safe.',
    'If you still feel unsure, wait and ask a trusted family member.',
  ];

  if (score >= 60) {
    level = 'high';
    verdict = 'High Risk — Likely Scam';
    summary = 'Multiple classic fraud signals were detected. Do not reply, click links, install apps, or enter your UPI PIN.';
    nextSteps = [
      'Stop replying immediately and block the sender number.',
      'Do NOT tap any link, call the number inside the message, or install any app.',
      'If you already paid or shared an OTP, start the Golden Hour protocol right now.',
      'Forward or report the message on chakshu (sancharsaathi.gov.in) or cybercrime.gov.in.',
    ];
  } else if (score >= 28) {
    level = 'suspicious';
    verdict = 'Suspicious — Proceed Carefully';
    summary = 'One or more warning signs appeared. Treat this as unverified until confirmed through an official channel.';
    nextSteps = [
      'Do not use the phone number or link provided inside the message.',
      'Open your official bank/utility app directly to check if any action is really due.',
      'If you are asked for money, OTP, or UPI PIN, treat it as a scam.',
    ];
  }

  return {
    id: `scan-${Date.now()}`,
    createdAt: Date.now(),
    inputType,
    snippet: text.slice(0, 140),
    analyzedText: text,
    score,
    level,
    verdict,
    summary,
    flags,
    nextSteps,
    source: inputType === 'screenshot' ? 'demo-ocr' : 'sample-fallback',
  };
}
