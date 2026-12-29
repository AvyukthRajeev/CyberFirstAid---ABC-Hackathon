export interface BankInfo {
  name: string;
  shortName: string;
  fraudHelpline: string;
  displayHelpline: string;
  isAppOnly?: boolean;
  keywords: string[];
}

export const INDIAN_BANKS: BankInfo[] = [
  {
    name: 'SBI',
    shortName: 'SBI',
    fraudHelpline: '1800111109',
    displayHelpline: '1800 11 1109',
    keywords: ['sbi', 'state bank', 'onlinesbi', 'yono', 'sbipsg'],
  },
  {
    name: 'HDFC Bank',
    shortName: 'HDFC Bank',
    fraudHelpline: '18002586161',
    displayHelpline: '1800 258 6161',
    keywords: ['hdfc', 'hdfcbk', 'hdfcbank'],
  },
  {
    name: 'ICICI Bank',
    shortName: 'ICICI Bank',
    fraudHelpline: '18002662',
    displayHelpline: '1800 2662',
    keywords: ['icici', 'icicib', 'imobile'],
  },
  {
    name: 'Axis Bank',
    shortName: 'Axis',
    fraudHelpline: '18001035577',
    displayHelpline: '1800 103 5577',
    keywords: ['axis', 'axisbk', 'axisbank'],
  },
  {
    name: 'Punjab National Bank',
    shortName: 'PNB',
    fraudHelpline: '18001800',
    displayHelpline: '1800 1800',
    keywords: ['pnb', 'punjab national', 'pnbone'],
  },
  {
    name: 'Kotak Mahindra Bank',
    shortName: 'Kotak',
    fraudHelpline: '18002090000',
    displayHelpline: '1800 209 0000',
    keywords: ['kotak', 'kotak811', 'kmbl'],
  },
  {
    name: 'Paytm',
    shortName: 'Paytm',
    fraudHelpline: '',
    displayHelpline: 'Use Help and Support inside the Paytm app',
    isAppOnly: true,
    keywords: ['paytm'],
  },
];

export function findBankByName(name: string): BankInfo | undefined {
  if (!name) return undefined;
  const lower = name.toLowerCase();
  return (
    INDIAN_BANKS.find(
      (b) => b.name.toLowerCase() === lower || b.shortName.toLowerCase() === lower
    ) ?? INDIAN_BANKS.find((b) => b.keywords.some((k) => lower.includes(k)))
  );
}
