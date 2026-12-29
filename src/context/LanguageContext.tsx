import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { readStorage, writeStorage } from '../utils/storage';

export type LangCode = 'en' | 'hi' | 'kn' | 'ne';

interface UiCopy {
  tagline: string;
  whatHappened: string;
  helplineReady: string;
  navHome: string;
  navTimer: string;
  navPanic: string;
  navScan: string;
  navLock: string;
  cardPaidTitle: string;
  cardPaidSub: string;
  cardHackedTitle: string;
  cardHackedSub: string;
  cardLostTitle: string;
  cardLostSub: string;
  cardScamTitle: string;
  cardScamSub: string;
  cardThreatTitle: string;
  cardThreatSub: string;
  lostMoneyFooter: string;
  blastLink: string;
}

const COPY: Record<LangCode, UiCopy> = {
  en: {
    tagline: 'First aid for cyber incidents',
    whatHappened: 'What happened?',
    helplineReady: '24×7 Helpline Ready',
    navHome: 'Home',
    navTimer: 'Golden Hour',
    navPanic: 'Panic Mode',
    navScan: 'Scam X-Ray',
    navLock: 'Blast Radius',
    cardPaidTitle: 'I Paid a Scammer',
    cardPaidSub: 'Start the 60-minute guide now',
    cardHackedTitle: 'Account Hacked',
    cardHackedSub: 'Take back control',
    cardLostTitle: 'Lost / Stolen Phone',
    cardLostSub: 'Lock your SIM & device fast',
    cardScamTitle: 'Suspicious Message',
    cardScamSub: 'Check it before you click',
    cardThreatTitle: 'Someone Is Threatening Me',
    cardThreatSub: 'Digital arrest or sextortion help',
    lostMoneyFooter: 'Call 1930 now',
    blastLink: 'Check your risk',
  },
  hi: {
    tagline: 'साइबर घटनाओं के लिए प्राथमिक उपचार',
    whatHappened: 'क्या हुआ?',
    helplineReady: '24×7 हेल्पलाइन तैयार',
    navHome: 'होम',
    navTimer: 'गोल्डन आवर',
    navPanic: 'पैनिक मोड',
    navScan: 'स्कैम एक्स-रे',
    navLock: 'ब्लास्ट रेडियस',
    cardPaidTitle: 'मैंने स्कैमर को पैसे दिए',
    cardPaidSub: 'अभी गोल्डन आवर शुरू करें',
    cardHackedTitle: 'अकाउंट हैक हो गया',
    cardHackedSub: 'नियंत्रण वापस लें',
    cardLostTitle: 'फोन खो गया / चोरी हुआ',
    cardLostSub: 'किसी के उपयोग से पहले लॉक करें',
    cardScamTitle: 'संदिग्ध संदेश',
    cardScamSub: 'क्लिक करने से पहले जांचें',
    cardThreatTitle: 'कोई मुझे धमका रहा है',
    cardThreatSub: 'डिजिटल अरेस्ट या ब्लैकमेल मदद',
    lostMoneyFooter: 'पैसे कट गए? अभी 1930 पर कॉल करें।',
    blastLink: 'आपके फोन में क्या है?',
  },
  kn: {
    tagline: 'ಸೈಬರ್ ಘಟನೆಗಳಿಗೆ ಪ್ರಥಮ ಚಿಕಿತ್ಸೆ',
    whatHappened: 'ಏನಾಯಿತು?',
    helplineReady: '24×7 ಸಹಾಯವಾಣಿ ಸಿದ್ಧ',
    navHome: 'ಮುಖಪುಟ',
    navTimer: 'ಗೋಲ್ಡನ್ ಅವರ್',
    navPanic: 'ಪ್ಯಾನಿಕ್ ಮೋಡ್',
    navScan: 'ಸ್ಕ್ಯಾಮ್ ಎಕ್ಸ್-ರೇ',
    navLock: 'ಬ್ಲಾಸ್ಟ್ ರೇಡಿಯಸ್',
    cardPaidTitle: 'ಸ್ಕ್ಯಾಮರ್‌ಗೆ ಹಣ ಕಳುಹಿಸಿದ್ದೇನೆ',
    cardPaidSub: 'ಈಗಲೇ ಗೋಲ್ಡನ್ ಅವರ್ ಪ್ರಾರಂಭಿಸಿ',
    cardHackedTitle: 'ಖಾತೆ ಹ್ಯಾಕ್ ಆಗಿದೆ',
    cardHackedSub: 'ನಿಯಂತ್ರಣ ಮರಳಿ ಪಡೆಯಿರಿ',
    cardLostTitle: 'ಫೋನ್ ಕಳೆದಿದೆ / ಕಳವಾಗಿದೆ',
    cardLostSub: 'ಬೇರೆಯವರು ಬಳಸುವ ಮುನ್ನ ಲಾಕ್ ಮಾಡಿ',
    cardScamTitle: 'ಅನುಮಾನಾಸ್ಪದ ಸಂದೇಶ',
    cardScamSub: 'ಕ್ಲಿಕ್ ಮಾಡುವ ಮುನ್ನ ಪರಿಶೀಲಿಸಿ',
    cardThreatTitle: 'ಯಾರೋ ನನಗೆ ಬೆದರಿಕೆ ಹಾಕುತ್ತಿದ್ದಾರೆ',
    cardThreatSub: 'ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್ ಅಥವಾ ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್ ಸಹಾಯ',
    lostMoneyFooter: 'ಹಣ ಕಳೆದಿದೆಯೇ? ಈಗಲೇ 1930 ಗೆ ಕರೆ ಮಾಡಿ.',
    blastLink: 'ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ ಏನಿದೆ?',
  },
  ne: {
    tagline: 'साइबर घटनाका लागि प्राथमिक उपचार',
    whatHappened: 'के भयो?',
    helplineReady: '24×7 हेल्पलाइन तयार',
    navHome: 'होम',
    navTimer: 'गोल्डेन आवर',
    navPanic: 'प्यानिक मोड',
    navScan: 'स्क्याम एक्स-रे',
    navLock: 'ब्लास्ट रेडियस',
    cardPaidTitle: 'मैले स्क्यामरलाई पैसा पठाएँ',
    cardPaidSub: 'अहिले गोल्डेन आवर सुरु गर्नुहोस्',
    cardHackedTitle: 'खाता ह्याक भयो',
    cardHackedSub: 'नियन्त्रण फिर्ता लिनुहोस्',
    cardLostTitle: 'फोन हरायो / चोरी भयो',
    cardLostSub: 'कसैले प्रयोग गर्नुअघि लक गर्नुहोस्',
    cardScamTitle: 'शंकास्पद सन्देश',
    cardScamSub: 'क्लिक गर्नुअघि जाँच गर्नुहोस्',
    cardThreatTitle: 'कसैले मलाई धम्क्याइरहेको छ',
    cardThreatSub: 'डिजिटल अरेस्ट वा ब्ल्याकमेल मद्दत',
    lostMoneyFooter: 'पैसा हरायो? अहिले 1930 मा कल गर्नुहोस्।',
    blastLink: 'जोखिम जाँच गर्नुहोस्',
  },
};

export const LANG_OPTIONS: { code: LangCode; short: string; label: string }[] = [
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'hi', short: 'हि', label: 'हिन्दी' },
  { code: 'kn', short: 'ಕ', label: 'ಕನ್ನಡ' },
  { code: 'ne', short: 'ने', label: 'नेपाली' },
];

interface LanguageContextValue {
  lang: LangCode;
  setLang: (code: LangCode) => void;
  t: UiCopy;
}

const LANG_STORAGE_KEY = 'cfa.lang.v1';

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<LangCode>(() => {
    const saved = readStorage<LangCode | null>(LANG_STORAGE_KEY, null);
    return saved === 'hi' || saved === 'kn' || saved === 'ne' ? saved : 'en';
  });

  useEffect(() => {
    writeStorage(LANG_STORAGE_KEY, lang);
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: COPY[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
