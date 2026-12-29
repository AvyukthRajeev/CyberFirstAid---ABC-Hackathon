export interface BankInfo {
  name: string;
  shortName: string;
  fraudHelpline: string;
  displayHelpline: string;
  smsHint?: string;
  keywords: string[];
}

export const INDIAN_BANKS: BankInfo[] = [
  {
    name: 'State Bank of India (SBI)',
    shortName: 'SBI',
    fraudHelpline: '18001234',
    displayHelpline: '1800 1234 / 1930',
    smsHint: 'Also SMS BLOCK to 567676 for card blocking',
    keywords: ['sbi', 'state bank', 'onlinesbi', 'yono', 'sbipsg'],
  },
  {
    name: 'HDFC Bank',
    shortName: 'HDFC',
    fraudHelpline: '18002586161',
    displayHelpline: '1800 258 6161',
    smsHint: 'Say "UPI fraud" to reach the unauthorized transaction desk',
    keywords: ['hdfc', 'hdfcbk', 'hdfcbank'],
  },
  {
    name: 'ICICI Bank',
    shortName: 'ICICI',
    fraudHelpline: '18001080',
    displayHelpline: '1800 1080',
    smsHint: 'Select unauthorized digital transaction option',
    keywords: ['icici', 'icicib', 'imobile'],
  },
  {
    name: 'Axis Bank',
    shortName: 'Axis',
    fraudHelpline: '18004195959',
    displayHelpline: '1800 419 5959',
    smsHint: 'SMS BLOCK <last 4 digits> to 56161600 for cards',
    keywords: ['axis', 'axisbk', 'axisbank'],
  },
  {
    name: 'Kotak Mahindra Bank',
    shortName: 'Kotak',
    fraudHelpline: '18602662666',
    displayHelpline: '1860 266 2666',
    smsHint: 'Ask to temporarily disable UPI & net banking',
    keywords: ['kotak', 'kotakb', 'kmbl'],
  },
  {
    name: 'Punjab National Bank (PNB)',
    shortName: 'PNB',
    fraudHelpline: '18001800',
    displayHelpline: '1800 1800 / 1800 2021',
    keywords: ['pnb', 'punjab national', 'pnbone'],
  },
  {
    name: 'Bank of Baroda',
    shortName: 'BoB',
    fraudHelpline: '18005700',
    displayHelpline: '1800 5700',
    keywords: ['baroda', 'bob', 'bobworld', 'bankofbaroda'],
  },
  {
    name: 'Canara Bank',
    shortName: 'Canara',
    fraudHelpline: '18001030',
    displayHelpline: '1800 1030',
    keywords: ['canara', 'cnrb'],
  },
  {
    name: 'Union Bank of India',
    shortName: 'Union Bank',
    fraudHelpline: '1800222244',
    displayHelpline: '1800 22 22 44',
    keywords: ['union bank', 'ubin', 'vyom'],
  },
  {
    name: 'IDFC FIRST Bank',
    shortName: 'IDFC FIRST',
    fraudHelpline: '180010888',
    displayHelpline: '1800 10 888',
    keywords: ['idfc', 'idfcfb'],
  },
  {
    name: 'Other Bank',
    shortName: 'Other',
    fraudHelpline: '1930',
    displayHelpline: 'Call 1930 or check back of debit card',
    keywords: [],
  },
];

export function findBankByName(name: string): BankInfo | undefined {
  if (!name) return undefined;
  const lower = name.toLowerCase();
  return (
    INDIAN_BANKS.find((b) => b.name.toLowerCase() === lower || b.shortName.toLowerCase() === lower) ??
    INDIAN_BANKS.find((b) => b.keywords.some((k) => lower.includes(k)))
  );
}
