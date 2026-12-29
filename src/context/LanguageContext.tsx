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
  // Golden Hour
  ghTitle: string;
  ghSub: string;
  ghStepDetails: string;
  ghStepProof: string;
  ghStepReport: string;
  ghStepLockdown: string;
  ghShowAll: string;
  ghStepView: string;
  ghCall1930: string;
  // Panic Mode
  pmLostTitle: string;
  pmLostSub: string;
  pmHackedTitle: string;
  pmHackedSub: string;
  pmThreatTitle: string;
  pmThreatSub: string;
  pmTabLost: string;
  pmTabHacked: string;
  pmTabThreat: string;
  pmReset: string;
  // Scam X-Ray
  sxTitle: string;
  sxSub: string;
  sxAnalyze: string;
  sxAnalyzing: string;
  sxPlaceholder: string;
  // Blast Radius
  brTitle: string;
  brSub: string;
  brReset: string;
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
    ghTitle: 'Golden Hour Protocol',
    ghSub: 'Stay calm. Do these steps one by one.',
    ghStepDetails: 'Details',
    ghStepProof: 'Proof',
    ghStepReport: 'Report',
    ghStepLockdown: 'Lockdown',
    ghShowAll: 'Show all steps',
    ghStepView: 'Step-by-step view',
    ghCall1930: 'Call 1930 (Free · 24×7)',
    pmLostTitle: 'Phone lost or stolen?',
    pmLostSub: 'Lock it before someone uses it.',
    pmHackedTitle: 'Account hacked?',
    pmHackedSub: 'Take back control.',
    pmThreatTitle: 'Someone is threatening me',
    pmThreatSub: 'Digital arrest, fake police calls, or sextortion — you are NOT in trouble.',
    pmTabLost: 'Lost Phone',
    pmTabHacked: 'Hacked',
    pmTabThreat: 'Threatened',
    pmReset: 'Reset',
    sxTitle: 'Scam X-Ray',
    sxSub: 'See the warning signs hidden in a message.',
    sxAnalyze: 'Analyze message',
    sxAnalyzing: 'Checking for warning signs…',
    sxPlaceholder: 'Paste the suspicious SMS, WhatsApp, or email here',
    brTitle: 'What’s on your phone?',
    brSub: 'Select what you use. We will tell you what to lock first.',
    brReset: 'Reset',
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
    cardPaidSub: 'अभी 60 मिनट की गाइड शुरू करें',
    cardHackedTitle: 'अकाउंट हैक हो गया',
    cardHackedSub: 'नियंत्रण वापस लें',
    cardLostTitle: 'फोन खो गया / चोरी हुआ',
    cardLostSub: 'सिम और फोन तुरंत लॉक करें',
    cardScamTitle: 'संदिग्ध संदेश',
    cardScamSub: 'क्लिक करने से पहले जांचें',
    cardThreatTitle: 'कोई मुझे धमका रहा है',
    cardThreatSub: 'डिजिटल अरेस्ट या ब्लैकमेल मदद',
    lostMoneyFooter: 'अभी 1930 पर कॉल करें',
    blastLink: 'जोखिम जांचें',
    ghTitle: 'गोल्डन आवर प्रोटोकॉल',
    ghSub: 'शांत रहें। ये कदम एक-एक करके करें।',
    ghStepDetails: 'विवरण',
    ghStepProof: 'सबूत',
    ghStepReport: 'रिपोर्ट',
    ghStepLockdown: 'लॉकडाउन',
    ghShowAll: 'सभी कदम दिखाएं',
    ghStepView: 'स्टेप-बाय-स्टेप देखें',
    ghCall1930: '1930 पर कॉल करें (मुफ्त · 24×7)',
    pmLostTitle: 'फोन खो गया या चोरी हो गया?',
    pmLostSub: 'किसी के इस्तेमाल करने से पहले इसे लॉक करें।',
    pmHackedTitle: 'अकाउंट हैक हो गया?',
    pmHackedSub: 'नियंत्रण वापस लें।',
    pmThreatTitle: 'कोई मुझे धमका रहा है',
    pmThreatSub: 'डिजिटल अरेस्ट या ब्लैकमेल — आप किसी मुसीबत में नहीं हैं।',
    pmTabLost: 'खोया फोन',
    pmTabHacked: 'हैक हुआ',
    pmTabThreat: 'धमकी',
    pmReset: 'रीसेट',
    sxTitle: 'स्कैम एक्स-रे',
    sxSub: 'संदेश में छिपे खतरे के संकेत देखें।',
    sxAnalyze: 'संदेश जांचें',
    sxAnalyzing: 'खतरे के संकेत जांच रहे हैं…',
    sxPlaceholder: 'संदिग्ध SMS, व्हाट्सऐप या ईमेल यहाँ पेस्ट करें',
    brTitle: 'आपके फोन में क्या है?',
    brSub: 'जो ऐप आप उपयोग करते हैं उन्हें चुनें। हम बताएंगे पहले क्या लॉक करें।',
    brReset: 'रीसेट',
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
    cardPaidSub: 'ಈಗಲೇ 60 ನಿಮಿಷದ ಮಾರ್ಗದರ್ಶಿ ಪ್ರಾರಂಭಿಸಿ',
    cardHackedTitle: 'ಖಾತೆ ಹ್ಯಾಕ್ ಆಗಿದೆ',
    cardHackedSub: 'ನಿಯಂತ್ರಣ ಮರಳಿ ಪಡೆಯಿರಿ',
    cardLostTitle: 'ಫೋನ್ ಕಳೆದಿದೆ / ಕಳವಾಗಿದೆ',
    cardLostSub: 'ಸಿಮ್ ಮತ್ತು ಫೋನ್ ತಕ್ಷಣ ಲಾಕ್ ಮಾಡಿ',
    cardScamTitle: 'ಅನುಮಾನಾಸ್ಪದ ಸಂದೇಶ',
    cardScamSub: 'ಕ್ಲಿಕ್ ಮಾಡುವ ಮುನ್ನ ಪರಿಶೀಲಿಸಿ',
    cardThreatTitle: 'ಯಾರೋ ನನಗೆ ಬೆದರಿಕೆ ಹಾಕುತ್ತಿದ್ದಾರೆ',
    cardThreatSub: 'ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್ ಅಥವಾ ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್ ಸಹಾಯ',
    lostMoneyFooter: 'ಈಗಲೇ 1930 ಗೆ ಕರೆ ಮಾಡಿ',
    blastLink: 'ಅಪಾಯ ಪರಿಶೀಲಿಸಿ',
    ghTitle: 'ಗೋಲ್ಡನ್ ಅವರ್ ಪ್ರೋಟೋಕಾಲ್',
    ghSub: 'ಶಾಂತವಾಗಿರಿ. ಈ ಹಂತಗಳನ್ನು ಒಂದೊಂದಾಗಿ ಮಾಡಿ.',
    ghStepDetails: 'ವಿವರಗಳು',
    ghStepProof: 'ಸಾಕ್ಷ್ಯ',
    ghStepReport: 'ವರದಿ',
    ghStepLockdown: 'ಲಾಕ್‌ಡೌನ್',
    ghShowAll: 'ಎಲ್ಲಾ ಹಂತಗಳನ್ನು ತೋರಿಸಿ',
    ghStepView: 'ಹಂತ-ಹಂತದ ನೋಟ',
    ghCall1930: '1930 ಗೆ ಕರೆ ಮಾಡಿ (ಉಚಿತ · 24×7)',
    pmLostTitle: 'ಫೋನ್ ಕಳೆದಿದೆ ಅಥವಾ ಕಳವಾಗಿದೆ?',
    pmLostSub: 'ಬೇರೆಯವರು ಬಳಸುವ ಮುನ್ನ ಲಾಕ್ ಮಾಡಿ.',
    pmHackedTitle: 'ಖಾತೆ ಹ್ಯಾಕ್ ಆಗಿದೆ?',
    pmHackedSub: 'ನಿಯಂತ್ರಣ ಮರಳಿ ಪಡೆಯಿರಿ.',
    pmThreatTitle: 'ಯಾರೋ ನನಗೆ ಬೆದರಿಕೆ ಹಾಕುತ್ತಿದ್ದಾರೆ',
    pmThreatSub: 'ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್ ಅಥವಾ ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್ — ನೀವು ಯಾವುದೇ ತೊಂದರೆಯಲ್ಲಿಲ್ಲ.',
    pmTabLost: 'ಕಳೆದ ಫೋನ್',
    pmTabHacked: 'ಹ್ಯಾಕ್ ಆಗಿದೆ',
    pmTabThreat: 'ಬೆದರಿಕೆ',
    pmReset: 'ಮರುಹೊಂದಿಸಿ',
    sxTitle: 'ಸ್ಕ್ಯಾಮ್ ಎಕ್ಸ್-ರೇ',
    sxSub: 'ಸಂದೇಶದಲ್ಲಿ ಅಡಗಿರುವ ಎಚ್ಚರಿಕೆಯ ಚಿಹ್ನೆಗಳನ್ನು ನೋಡಿ.',
    sxAnalyze: 'ಸಂದೇಶ ಪರಿಶೀಲಿಸಿ',
    sxAnalyzing: 'ಎಚ್ಚರಿಕೆಯ ಚಿಹ್ನೆಗಳನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ…',
    sxPlaceholder: 'ಅನುಮಾನಾಸ್ಪದ SMS, ವಾಟ್ಸಾಪ್ ಅಥವಾ ಇಮೇಲ್ ಇಲ್ಲಿ ಪೇಸ್ಟ್ ಮಾಡಿ',
    brTitle: 'ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ ಏನಿದೆ?',
    brSub: 'ನೀವು ಬಳಸುವ ಆ್ಯಪ್‌ಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಿ. ಮೊದಲು ಏನನ್ನು ಲಾಕ್ ಮಾಡಬೇಕೆಂದು ನಾವು ತಿಳಿಸುತ್ತೇವೆ.',
    brReset: 'ಮರುಹೊಂದಿಸಿ',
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
    cardPaidSub: 'अहिले ६० मिनेटको गाइड सुरु गर्नुहोस्',
    cardHackedTitle: 'खाता ह्याक भयो',
    cardHackedSub: 'नियन्त्रण फिर्ता लिनुहोस्',
    cardLostTitle: 'फोन हरायो / चोरी भयो',
    cardLostSub: 'सिम र फोन तुरुन्त लक गर्नुहोस्',
    cardScamTitle: 'शंकास्पद सन्देश',
    cardScamSub: 'क्लिक गर्नुअघि जाँच गर्नुहोस्',
    cardThreatTitle: 'कसैले मलाई धम्क्याइरहेको छ',
    cardThreatSub: 'डिजिटल अरेस्ट वा ब्ल्याकमेल मद्दत',
    lostMoneyFooter: 'अहिले 1930 मा कल गर्नुहोस्',
    blastLink: 'जोखिम जाँच गर्नुहोस्',
    ghTitle: 'गोल्डेन आवर प्रोटोकल',
    ghSub: 'शान्त रहनुहोस्। यी चरणहरू एक-एक गरी गर्नुहोस्।',
    ghStepDetails: 'विवरण',
    ghStepProof: 'प्रमाण',
    ghStepReport: 'रिपोर्ट',
    ghStepLockdown: 'लकडाउन',
    ghShowAll: 'सबै चरण देखाउनुहोस्',
    ghStepView: 'चरणबद्ध दृश्य',
    ghCall1930: '1930 मा कल गर्नुहोस् (निःशुल्क · 24×7)',
    pmLostTitle: 'फोन हरायो वा चोरी भयो?',
    pmLostSub: 'कसैले प्रयोग गर्नुअघि लक गर्नुहोस्।',
    pmHackedTitle: 'खाता ह्याक भयो?',
    pmHackedSub: 'नियन्त्रण फिर्ता लिनुहोस्।',
    pmThreatTitle: 'कसैले मलाई धम्क्याइरहेको छ',
    pmThreatSub: 'डिजिटल अरेस्ट वा ब्ल्याकमेल — तपाईं कुनै समस्यामा हुनुहुन्न।',
    pmTabLost: 'हराएको फोन',
    pmTabHacked: 'ह्याक भयो',
    pmTabThreat: 'धम्की',
    pmReset: 'रिसेट',
    sxTitle: 'स्क्याम एक्स-रे',
    sxSub: 'सन्देशमा लुकेका चेतावनी संकेतहरू हेर्नुहोस्।',
    sxAnalyze: 'सन्देश जाँच गर्नुहोस्',
    sxAnalyzing: 'चेतावनी संकेतहरू जाँच हुँदैछ…',
    sxPlaceholder: 'शंकास्पद SMS, व्हाट्सएप वा इमेल यहाँ पेस्ट गर्नुहोस्',
    brTitle: 'तपाईंको फोनमा के छ?',
    brSub: 'तपाईंले प्रयोग गर्ने एपहरू छान्नुहोस्। पहिले के लक गर्ने हामी बताउनेछौं।',
    brReset: 'रिसेट',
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
