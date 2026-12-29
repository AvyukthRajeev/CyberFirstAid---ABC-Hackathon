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
    title: 'Phone lost or stolen?',
    subtitle: 'Lock it before someone uses it.',
    steps: [
      {
        id: 'lp-sim',
        title: 'Block your SIM',
        detail: 'Call your mobile operator from another phone.',
        priority: 'critical',
      },
      {
        id: 'lp-locate',
        title: 'Lock your phone',
        detail: 'Android: android.com/find. iPhone: icloud.com/find.',
        priority: 'critical',
        actionLabel: 'Open android.com/find',
        actionHref: 'https://www.google.com/android/find/',
        actionExternal: true,
      },
      {
        id: 'lp-bank',
        title: 'Block UPI and banking',
        detail: 'Call your bank.',
        priority: 'critical',
      },
      {
        id: 'lp-fir',
        title: 'File a police complaint',
        detail: 'Keep a copy. You need it for the next step.',
        priority: 'high',
      },
      {
        id: 'lp-imei',
        title: 'Block the IMEI',
        detail: 'Use sancharsaathi.gov.in so the phone cannot be used on Indian networks.',
        priority: 'high',
        actionLabel: 'Open sancharsaathi.gov.in',
        actionHref: 'https://sancharsaathi.gov.in/',
        actionExternal: true,
      },
    ],
  },
  'account-hacked': {
    title: 'Account hacked?',
    subtitle: 'Take back control.',
    steps: [
      {
        id: 'ah-password',
        title: 'Change your password',
        detail: 'Use a device you trust.',
        priority: 'critical',
      },
      {
        id: 'ah-sessions',
        title: 'Log out of all devices',
        detail: 'Find this in the account’s security settings.',
        priority: 'critical',
      },
      {
        id: 'ah-recovery',
        title: 'Check recovery details',
        detail: 'Remove any email or number you do not know.',
        priority: 'critical',
      },
      {
        id: 'ah-2fa',
        title: 'Turn on 2-step verification',
        detail: 'It blocks most repeat attempts.',
        priority: 'high',
      },
      {
        id: 'ah-warn',
        title: 'Warn your contacts',
        detail: 'Tell them to ignore money requests from you.',
        priority: 'high',
      },
      {
        id: 'ah-report',
        title: 'Report it',
        detail: 'Use cybercrime.gov.in. If money is gone, call 1930.',
        priority: 'standard',
        actionLabel: 'Open cybercrime.gov.in',
        actionHref: 'https://cybercrime.gov.in/',
        actionExternal: true,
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
