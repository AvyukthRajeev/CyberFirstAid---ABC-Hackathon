import type { PanicModeType, PanicStep } from '../types/incident';

export const PANIC_CHECKLISTS: Record<
  PanicModeType,
  {
    title: string;
    subtitle: string;
    steps: PanicStep[];
  }
> = {
  'lost-phone': {
    title: 'Lost / Stolen Phone',
    subtitle: 'Lock your device, block your SIM, and protect UPI before anyone accesses OTPs.',
    steps: [
      {
        id: 'lp-locate',
        title: 'Lock & locate your phone remotely',
        detail:
          'Use another phone or laptop to sign in to Find My Device (Android) or Find My (iPhone). Turn on Lost Mode and lock the screen.',
        priority: 'critical',
        actionLabel: 'Open Google Find My Device',
        actionHref: 'https://www.google.com/android/find/',
        actionExternal: true,
        tip: 'Do NOT erase immediately unless you are sure it cannot be recovered — erasing stops live location.',
      },
      {
        id: 'lp-sim',
        title: 'Block your SIM card right away',
        detail:
          'Call your mobile operator from another phone and suspend the SIM so scammers cannot receive bank OTPs or reset WhatsApp.',
        priority: 'critical',
        tip: 'Jio: 1800-889-9999 · Airtel: 198 / 1800-103-4444 · Vi: 198 · BSNL: 1800-180-1503',
      },
      {
        id: 'lp-bank',
        title: 'Freeze UPI, cards & mobile banking',
        detail:
          'Call your bank’s 24x7 fraud desk to temporarily block UPI, debit/credit cards, and net banking linked to that number.',
        priority: 'critical',
        actionLabel: 'Call 1930 if money was moved',
        actionHref: 'tel:1930',
      },
      {
        id: 'lp-ceir',
        title: 'Block the phone’s IMEI on CEIR',
        detail:
          'Register on India’s official Central Equipment Identity Register so the handset cannot be used on any Indian telecom network.',
        priority: 'high',
        actionLabel: 'Open ceir.gov.in',
        actionHref: 'https://www.ceir.gov.in/Request/CeirUserBlockRequestDirect.jsp',
        actionExternal: true,
        tip: 'You can find your IMEI on the phone box, purchase invoice, or Google Find My Device.',
      },
      {
        id: 'lp-passwords',
        title: 'Change Google / Apple & email passwords',
        detail:
          'Sign out all active sessions for your primary email, WhatsApp, and payment apps from a trusted device.',
        priority: 'high',
      },
      {
        id: 'lp-fir',
        title: 'File a Lost/Stolen Report (e-FIR)',
        detail:
          'Keep the complaint copy — you will need it for CEIR blocking, SIM replacement, and any insurance claim.',
        priority: 'standard',
      },
    ],
  },
  'account-hacked': {
    title: 'Account Hacked',
    subtitle: 'Kick out the attacker, lock down recovery options, and stop them from targeting friends.',
    steps: [
      {
        id: 'ah-password',
        title: 'Change your password from a clean device',
        detail:
          'Use a strong, unique password you have never used elsewhere. If you are locked out, start the official account recovery flow immediately.',
        priority: 'critical',
        tip: 'Prioritize your primary email first — it controls password resets for every other app.',
      },
      {
        id: 'ah-sessions',
        title: 'Log out all other active sessions',
        detail:
          'Open Security → Your Devices / Active Sessions and remove every phone, browser, or location you do not recognize.',
        priority: 'critical',
      },
      {
        id: 'ah-2fa',
        title: 'Turn on 2-step verification (2FA)',
        detail:
          'Prefer an authenticator app (Google Authenticator / Authy) over SMS OTP. Save backup codes safely offline.',
        priority: 'critical',
      },
      {
        id: 'ah-recovery',
        title: 'Check recovery phone, email & forwarding',
        detail:
          'Attackers often add their own email forwarding rule or backup phone number so they can sneak back in later.',
        priority: 'high',
        tip: 'Check Gmail Settings → Forwarding and POP/IMAP & connected third-party apps.',
      },
      {
        id: 'ah-warn',
        title: 'Warn close contacts not to send money',
        detail:
          'Post a quick heads-up on another channel so friends and family ignore urgent UPI requests pretending to be you.',
        priority: 'high',
      },
      {
        id: 'ah-money',
        title: 'Check bank & UPI statements for surprises',
        detail:
          'Look closely at the last 48 hours of transactions. If any unauthorized transfer occurred, start Golden Hour immediately.',
        priority: 'standard',
      },
    ],
  },
};

export const TELECOM_HELPLINES = [
  { carrier: 'Jio', number: '18008899999', display: '1800-889-9999' },
  { carrier: 'Airtel', number: '18001034444', display: '1800-103-4444' },
  { carrier: 'Vi', number: '18002700000', display: '1800-270-0000' },
  { carrier: 'BSNL', number: '18001801503', display: '1800-180-1503' },
];
