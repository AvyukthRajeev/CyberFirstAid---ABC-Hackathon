import type {
  BlastRadiusAnswers,
  BlastRadiusReport,
  ExposureDomain,
  RiskLevel,
  TriageAnswer,
} from '../types/incident';

function points(ans: TriageAnswer | null, yesPts: number): number {
  if (ans === 'yes') return yesPts;
  if (ans === 'unsure') return Math.round(yesPts * 0.55);
  return 0;
}

function levelFromScore(score: number): RiskLevel {
  if (score >= 60) return 'high';
  if (score >= 25) return 'suspicious';
  return 'low';
}

export function calculateBlastRadius(answers: BlastRadiusAnswers): BlastRadiusReport {
  const moneyScore = Math.min(
    100,
    points(answers.enteredUpiPin, 65) +
      points(answers.sharedOtp, 45) +
      points(answers.installedRemoteApp, 50)
  );
  const identityScore = Math.min(
    100,
    points(answers.sharedKycDocs, 75) + points(answers.sharedOtp, 20)
  );
  const accountsScore = Math.min(
    100,
    points(answers.clickedPhishingLink, 55) +
      points(answers.reusedPassword, 45) +
      points(answers.sharedOtp, 20)
  );
  const deviceScore = Math.min(
    100,
    points(answers.installedRemoteApp, 90) + points(answers.clickedPhishingLink, 20)
  );

  const moneyLevel = levelFromScore(moneyScore);
  const identityLevel = levelFromScore(identityScore);
  const accountsLevel = levelFromScore(accountsScore);
  const deviceLevel = levelFromScore(deviceScore);

  const domains: ExposureDomain[] = [
    {
      id: 'money',
      title: 'Money, UPI & Bank Accounts',
      level: moneyLevel,
      headline:
        moneyLevel === 'high'
          ? 'Immediate debit risk'
          : moneyLevel === 'suspicious'
          ? 'Monitor closely for 48 hours'
          : 'Low immediate money exposure',
      explanation:
        moneyLevel === 'high'
          ? 'Entering a UPI PIN, sharing an OTP, or allowing remote access can let scammers trigger or approve unauthorized transfers.'
          : moneyLevel === 'suspicious'
          ? 'Some credential uncertainty exists. Check recent UPI/bank alerts and lower daily transaction limits temporarily.'
          : 'Based on your answers, attackers do not appear to have direct payment approval.',
      actions:
        moneyLevel === 'low'
          ? [{ id: 'm-1', text: 'Keep SMS/email debit alerts turned on' }]
          : [
              {
                id: 'm-1',
                text: 'Call 1930 & open Golden Hour if any money was debited',
                route: '/golden-hour',
                routeLabel: 'Open Golden Hour',
              },
              { id: 'm-2', text: 'Ask your bank to temporarily freeze UPI / reduce daily limit' },
              { id: 'm-3', text: 'Reset your UPI PIN from inside your official payment app' },
            ],
    },
    {
      id: 'device',
      title: 'Phone & Device Integrity',
      level: deviceLevel,
      headline:
        deviceLevel === 'high'
          ? 'Possible remote control or malware'
          : deviceLevel === 'suspicious'
          ? 'Check installed apps & permissions'
          : 'No obvious device compromise',
      explanation:
        deviceLevel === 'high'
          ? 'Remote support apps or side-loaded APKs can read SMS OTPs and mirror your screen while you unlock banking apps.'
          : 'Even without remote apps, review unknown browser downloads and accessibility permissions.',
      actions:
        deviceLevel === 'high'
          ? [
              { id: 'd-1', text: 'Turn off mobile data / Wi-Fi while uninstalling unknown APKs' },
              { id: 'd-2', text: 'Remove AnyDesk, TeamViewer, QuickSupport, or unfamiliar apps' },
              { id: 'd-3', text: 'Run Google Play Protect scan (or consider factory reset after backup)' },
            ]
          : [{ id: 'd-1', text: 'Quick check: verify no unknown apps have SMS or Accessibility access' }],
    },
    {
      id: 'accounts',
      title: 'Email, Social & Cloud Accounts',
      level: accountsLevel,
      headline:
        accountsLevel === 'high'
          ? 'High takeover risk via reused passwords'
          : accountsLevel === 'suspicious'
          ? 'Rotate passwords proactively'
          : 'Accounts look contained',
      explanation:
        accountsLevel === 'high'
          ? 'Phishing links plus reused passwords allow attackers to jump straight from one leaked login into your primary email and social media.'
          : 'Using unique passwords and authenticator-based 2FA prevents cascading takeovers.',
      actions:
        accountsLevel === 'low'
          ? [{ id: 'a-1', text: 'Ensure 2-step verification is active on your primary email' }]
          : [
              {
                id: 'a-1',
                text: 'Follow Account Hacked steps to log out sessions & enable 2FA',
                route: '/panic?mode=account-hacked',
                routeLabel: 'Open Panic Mode',
              },
              { id: 'a-2', text: 'Change password on your primary email first, then every reused site' },
            ],
    },
    {
      id: 'identity',
      title: 'SIM, Aadhaar, PAN & Identity',
      level: identityLevel,
      headline:
        identityLevel === 'high'
          ? 'Identity misuse / loan fraud risk'
          : identityLevel === 'suspicious'
          ? 'Keep an eye on credit enquiries'
          : 'Low identity exposure',
      explanation:
        identityLevel === 'high'
          ? 'Shared Aadhaar/PAN copies or selfies can be misused for fake SIMs, KYC impersonation, or instant loan applications.'
          : 'If documents were not shared, identity impersonation risk stays minimal.',
      actions:
        identityLevel === 'low'
          ? [{ id: 'i-1', text: 'Never send unmasked Aadhaar — use masked Aadhaar when needed' }]
          : [
              { id: 'i-1', text: 'Lock your Aadhaar biometrics via myAadhaar / mAadhaar app' },
              { id: 'i-2', text: 'Check active SIMs issued in your name on tafcop.sancharsaathi.gov.in' },
              { id: 'i-3', text: 'Monitor your CIBIL / credit report for unauthorized loan checks' },
            ],
    },
  ];

  const overallScore = Math.max(moneyScore, deviceScore, accountsScore, identityScore);
  const overallLevel = levelFromScore(overallScore);

  const summary =
    overallLevel === 'high'
      ? 'High exposure in at least one critical area. Act on the red cards first — containment takes less than 15 minutes.'
      : overallLevel === 'suspicious'
      ? 'Moderate exposure. No need to panic, but complete the amber action steps today to close any gaps.'
      : 'Good news — your blast radius appears limited. Still finish the quick hygiene checks below.';

  return {
    overallLevel,
    overallScore,
    summary,
    domains,
    calculatedAt: Date.now(),
  };
}
