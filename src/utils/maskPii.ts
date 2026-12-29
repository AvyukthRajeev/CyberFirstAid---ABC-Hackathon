/**
 * Lightweight client-side PII masking run before sending text to /api/scan,
 * so raw card numbers, account numbers, OTPs, and phone numbers never leave the browser.
 * Mirrors the placeholder conventions used by api/scan.js.
 */
export function maskSensitiveData(input: string): string {
  let text = input;

  // 1. Pre-masked card numbers like "XXXX XXXX XXXX 1234"
  text = text.replace(/(?<![a-zA-Z0-9*])(?:[xX*]{4}[ \t-]){2,3}\d{4}\b/g, '[CARD]');

  // 2. Contextual bank account numbers (e.g. "A/c XX1234", "account no. 123456789012")
  text = text.replace(
    /\b((?:a\/c|ac|acct|account|acc)(?:[ \t.]*(?:no\.?|number|#|ending[ \t]+(?:in|with)|is))?[ \t:=-]+)((?:[xX*]{4}|\d{3,4})(?:[ \t-](?:[xX*]{4}|\d{3,4})){2,4}|[xX*]*\d{4,18}|[xX*]{2,}\d{2,6})\b/gi,
    (match, prefix: string, value: string) => {
      const digits = value.replace(/\D/g, '');
      const hasMask = /[xX*]/.test(value);
      if (digits.length >= 4 || (hasMask && digits.length >= 2)) {
        return `${prefix}[ACCOUNT]`;
      }
      return match;
    }
  );

  // 3. Unmasked card numbers (13-19 digits)
  text = text.replace(
    /(?<!\d)(?:\d{4}[ \t-]){2,3}\d{3,4}(?:[ \t-]\d{1,3})?(?!\d)|(?<!\d)\d{4}[ \t-]\d{6}[ \t-]\d{5}(?!\d)|(?<!\d)\d{13,19}(?!\d)/g,
    (match) => {
      const digits = match.replace(/\D/g, '');
      return digits.length >= 13 && digits.length <= 19 ? '[CARD]' : match;
    }
  );

  // 4. Contextual OTPs / verification codes / UPI PINs
  text = text.replace(
    /\b((?:otp|one[- \t]?time[- \t]?pass(?:word|code)|verification[ \t]+code|security[ \t]+code|auth(?:entication)?[ \t]+code|login[ \t]+code|upi[ \t]+pin|pin)(?:[ \t]+for[ \t]+[^:\n]{1,25}?)?(?:[ \t]*[:=-]|[ \t]+is)?[ \t]+)(\d{3}[ \t-]\d{3}|\d{4,8})\b/gi,
    '$1[OTP]'
  );

  // 5. Indian mobile numbers (e.g. +91 9876543210 or 9876543210)
  text = text.replace(/(?<!\d)(?:\+91[ \t-]?)?[6-9]\d{4}[ \t-]?\d{5}(?!\d)/g, '[PHONE]');

  return text;
}
