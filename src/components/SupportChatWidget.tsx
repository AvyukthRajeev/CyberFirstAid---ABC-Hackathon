import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bot,
  HeartHandshake,
  Loader2,
  PhoneCall,
  RotateCcw,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { type ChatMessage, sendChatMessage } from '../services/api';
import { LANG_OPTIONS, type LangCode, useLanguage } from '../context/LanguageContext';
import { readStorage, writeStorage } from '../utils/storage';

const CHAT_STORAGE_KEY = 'cfa.supportChat.v1';
const MAX_INPUT_LEN = 800;

interface DisplayMessage extends ChatMessage {
  id: string;
  isOfflineFallback?: boolean;
}

interface ChatLocaleCopy {
  title: string;
  subtitle: string;
  welcome: string;
  commonDoubts: string;
  quickDoubts: string[];
  thinking: string;
  safetyNote: string;
  placeholder: string;
  offlineLabel: string;
  fallbackDefault: string;
  fallbackMoneyBack: string;
  fallbackTimer: string;
  fallbackOtp: string;
  fallbackPortal: string;
  fallbackPhone: string;
}

const CHAT_COPY: Record<LangCode, ChatLocaleCopy> = {
  en: {
    title: 'Calm Support AI',
    subtitle: 'Here to help you feel safe',
    welcome:
      "Take a slow breath — you don't have to figure this out alone. Tell me what happened and I'll guide you step by step.",
    commonDoubts: 'Common doubts',
    quickDoubts: [
      'Will I get my money back?',
      'Is it too late after 1 hour?',
      'I shared my OTP — what now?',
      'How do I report online?',
    ],
    thinking: 'Thinking carefully…',
    safetyNote: 'Never share OTP, PIN, or passwords',
    placeholder: 'Ask what to do next…',
    offlineLabel: 'Quick calm guide (live AI unavailable)',
    fallbackDefault:
      'I hear you, and we’ll take this step by step. Live AI couldn’t be reached just now: never share any OTP, UPI PIN, or password with anyone. If money was lost, call 1930 right away and open Golden Hour. If you have a suspicious message, paste it into Scam X-Ray.',
    fallbackMoneyBack:
      'The sooner you call 1930 and alert your bank’s fraud line, the better the chance of freezing the money. Keep your UTR number, UPI ID, and screenshot ready, and ask for a complaint number.',
    fallbackTimer:
      '60 minutes is only an urgency guide, never a deadline where everything is lost. It is still worth calling 1930, alerting your bank, and filing at cybercrime.gov.in right now.',
    fallbackOtp:
      'Stay calm. 1) Check your bank/UPI app for unexpected debits, 2) Call your bank’s fraud line to pause UPI or lower your limit, 3) Change your email and banking passwords, and 4) If money moved, call 1930 immediately.',
    fallbackPortal:
      'Visit cybercrime.gov.in → select Report Financial Fraud (or call 1930 first). Keep your UTR / Transaction ID, scammer UPI ID, date/time, and payment screenshot ready.',
    fallbackPhone:
      '1) Block your SIM with your mobile operator, 2) Lock your phone using android.com/find or icloud.com/find, 3) Call your bank to pause UPI/banking, and 4) Block your IMEI on sancharsaathi.gov.in after filing a police complaint.',
  },
  hi: {
    title: 'शांत सहायता AI',
    subtitle: 'आप अकेले नहीं हैं — कदम दर कदम मदद',
    welcome:
      'गहरी सांस लें — घबराने की ज़रूरत नहीं है। मुझे बताइए क्या हुआ, मैं आपको एक-एक कदम समझाऊँगा।',
    commonDoubts: 'आम सवाल',
    quickDoubts: [
      'क्या मेरे पैसे वापस मिलेंगे?',
      '1 घंटे बाद भी शिकायत कर सकते हैं?',
      'मैंने OTP बता दिया — अब क्या करूँ?',
      'ऑनलाइन शिकायत कैसे करें?',
    ],
    thinking: 'जवाब तैयार हो रहा है…',
    safetyNote: 'OTP, PIN या पासवर्ड किसी को न बताएँ',
    placeholder: 'आगे क्या करें, पूछें…',
    offlineLabel: 'त्वरित गाइड (लाइव AI उपलब्ध नहीं)',
    fallbackDefault:
      'चिंता न करें, हम एक-एक कदम चलेंगे। अभी लाइव AI उपलब्ध नहीं है: किसी को भी OTP, UPI PIN या पासवर्ड न बताएँ। अगर पैसे कट गए हैं, तो तुरंत 1930 पर कॉल करें और गोल्डन आवर खोलें। संदिग्ध संदेश को स्कैम एक्स-रे में जाँचें।',
    fallbackMoneyBack:
      'जितनी जल्दी आप 1930 और अपने बैंक की फ्रॉड लाइन को कॉल करेंगे, पैसे फ्रीज़ होने की संभावना उतनी बेहतर होगी। UTR नंबर, UPI ID और स्क्रीनशॉट तैयार रखें और शिकायत नंबर ज़रूर लें।',
    fallbackTimer:
      '60 मिनट केवल जल्दी कार्रवाई का मार्गदर्शक है, कोई अंतिम समय-सीमा नहीं। अभी भी 1930 पर कॉल करना, बैंक को बताना और cybercrime.gov.in पर शिकायत दर्ज करना बहुत ज़रूरी है।',
    fallbackOtp:
      'शांत रहें। 1) बैंक/UPI ऐप में कोई अनजान लेन-देन देखें, 2) बैंक को कॉल करके UPI रोकें या लिमिट कम करें, 3) ईमेल और बैंकिंग पासवर्ड बदलें, 4) पैसे कटे हों तो तुरंत 1930 पर कॉल करें।',
    fallbackPortal:
      'cybercrime.gov.in पर जाएँ → Report Financial Fraud चुनें (या पहले 1930 पर कॉल करें)। UTR नंबर, स्कैमर की UPI ID, समय और स्क्रीनशॉट पास रखें।',
    fallbackPhone:
      '1) मोबाइल ऑपरेटर से SIM तुरंत ब्लॉक कराएँ, 2) android.com/find या icloud.com/find से फोन लॉक करें, 3) बैंक से UPI/बैंकिंग रुकवाएँ, 4) पुलिस शिकायत के बाद sancharsaathi.gov.in पर IMEI ब्लॉक करें।',
  },
  kn: {
    title: 'ಶಾಂತ ಸಹಾಯ AI',
    subtitle: 'ನೀವು ಒಬ್ಬರೇ ಅಲ್ಲ — ಹಂತ ಹಂತವಾಗಿ ಸಹಾಯ',
    welcome:
      'ನಿಧಾನವಾಗಿ ಉಸಿರಾಡಿ — ಗಾಬರಿಯಾಗಬೇಡಿ. ಏನಾಯಿತು ಎಂದು ನನಗೆ ತಿಳಿಸಿ, ನಾನು ಹಂತ ಹಂತವಾಗಿ ನಿಮಗೆ ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತೇನೆ.',
    commonDoubts: 'ಸಾಮಾನ್ಯ ಪ್ರಶ್ನೆಗಳು',
    quickDoubts: [
      'ನನ್ನ ಹಣ ಮರಳಿ ಸಿಗುತ್ತದೆಯೇ?',
      '1 ಗಂಟೆಯ ನಂತರ ದೂರು ನೀಡಬಹುದೇ?',
      'ನಾನು OTP ಹಂಚಿಕೊಂಡೆ — ಈಗ ಏನು ಮಾಡಲಿ?',
      'ಆನ್‌ಲೈನ್ ದೂರು ಹೇಗೆ ನೀಡುವುದು?',
    ],
    thinking: 'ಎಚ್ಚರಿಕೆಯಿಂದ ಯೋಚಿಸುತ್ತಿದ್ದೇವೆ…',
    safetyNote: 'OTP, PIN ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ',
    placeholder: 'ಮುಂದೆ ಏನು ಮಾಡಬೇಕು ಎಂದು ಕೇಳಿ…',
    offlineLabel: 'ತ್ವರಿತ ಮಾರ್ಗದರ್ಶಿ (ಲೈವ್ AI ಲಭ್ಯವಿಲ್ಲ)',
    fallbackDefault:
      'ಚಿಂತಿಸಬೇಡಿ, ಒಂದೊಂದೇ ಹಂತ ಮಾಡೋಣ. ಈಗ ಲೈವ್ AI ಸಂಪರ್ಕವಾಗಲಿಲ್ಲ: OTP, UPI PIN ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ಯಾರಿಗೂ ನೀಡಬೇಡಿ. ಹಣ ಕಳೆದಿದ್ದರೆ ತಕ್ಷಣ 1930 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ಗೋಲ್ಡನ್ ಅವರ್ ತೆರೆಯಿರಿ. ಅನುಮಾನಾಸ್ಪದ ಸಂದೇಶವನ್ನು ಸ್ಕ್ಯಾಮ್ ಎಕ್ಸ್-ರೇನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.',
    fallbackMoneyBack:
      'ನೀವು ಎಷ್ಟು ಬೇಗ 1930 ಮತ್ತು ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಫ್ರಾಡ್ ಲೈನ್‌ಗೆ ಕರೆ ಮಾಡುತ್ತೀರೋ, ಹಣವನ್ನು ಫ್ರೀಜ್ ಮಾಡುವ ಸಾಧ್ಯತೆ ಹೆಚ್ಚು. UTR ಸಂಖ್ಯೆ, UPI ID ಮತ್ತು ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಸಿದ್ಧವಾಗಿಟ್ಟುಕೊಳ್ಳಿ.',
    fallbackTimer:
      '60 ನಿಮಿಷ ಎಂಬುದು ತ್ವರಿತ ಕ್ರಮದ ಮಾರ್ಗದರ್ಶಿ ಮಾತ್ರ, ಕೊನೆಯ ಗಡುವಲ್ಲ. ಈಗಲೂ 1930 ಗೆ ಕರೆ ಮಾಡುವುದು, ಬ್ಯಾಂಕಿಗೆ ತಿಳಿಸುವುದು ಮತ್ತು cybercrime.gov.in ನಲ್ಲಿ ದೂರು ನೀಡುವುದು ತುಂಬಾ ಉಪಯುಕ್ತ.',
    fallbackOtp:
      'ಶಾಂತವಾಗಿರಿ. 1) ಬ್ಯಾಂಕ್/UPI ಆ್ಯಪ್‌ನಲ್ಲಿ ಅನಧಿಕೃತ ಕಡಿತ ಇದೆಯೇ ನೋಡಿ, 2) ಬ್ಯಾಂಕಿಗೆ ಕರೆ ಮಾಡಿ UPI ತಾತ್ಕಾಲಿಕವಾಗಿ ನಿಲ್ಲಿಸಿ, 3) ಇಮೇಲ್ ಮತ್ತು ಬ್ಯಾಂಕಿಂಗ್ ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ, 4) ಹಣ ಹೋಗಿದ್ದರೆ ತಕ್ಷಣ 1930 ಗೆ ಕರೆ ಮಾಡಿ.',
    fallbackPortal:
      'cybercrime.gov.in ಗೆ ಭೇಟಿ ನೀಡಿ → Report Financial Fraud ಆಯ್ಕೆಮಾಡಿ (ಅಥವಾ ಮೊದಲು 1930 ಗೆ ಕರೆ ಮಾಡಿ). UTR ಸಂಖ್ಯೆ, ಸ್ಕ್ಯಾಮರ್ UPI ID, ದಿನಾಂಕ/ಸಮಯ ಮತ್ತು ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಸಿದ್ಧವಾಗಿರಲಿ.',
    fallbackPhone:
      '1) ಮೊಬೈಲ್ ಆಪರೇಟರ್‌ಗೆ ಕರೆ ಮಾಡಿ SIM ಬ್ಲಾಕ್ ಮಾಡಿ, 2) android.com/find ಅಥವಾ icloud.com/find ಬಳಸಿ ಫೋನ್ ಲಾಕ್ ಮಾಡಿ, 3) ಬ್ಯಾಂಕಿಗೆ ಕರೆ ಮಾಡಿ UPI ನಿಲ್ಲಿಸಿ, 4) ಪೊಲೀಸ್ ದೂರಿನ ನಂತರ sancharsaathi.gov.in ನಲ್ಲಿ IMEI ಬ್ಲಾಕ್ ಮಾಡಿ.',
  },
  ne: {
    title: 'शान्त सहायता AI',
    subtitle: 'तपाईं एक्लै हुनुहुन्न — चरणबद्ध सहयोग',
    welcome:
      'लामो सास लिनुहोस् — आत्तिनु पर्दैन। के भयो मलाई भन्नुहोस्, म तपाईंलाई चरणबद्ध रूपमा सहयोग गर्नेछु।',
    commonDoubts: 'सामान्य प्रश्नहरू',
    quickDoubts: [
      'के मेरो पैसा फिर्ता आउँछ?',
      '१ घण्टा पछि पनि उजुरी गर्न मिल्छ?',
      'मैले OTP दिएँ — अब के गरूँ?',
      'अनलाइन उजुरी कसरी गर्ने?',
    ],
    thinking: 'जवाफ तयार हुँदैछ…',
    safetyNote: 'OTP, PIN वा पासवर्ड कसैलाई नदिनुहोस्',
    placeholder: 'अब के गर्ने, सोध्नुहोस्…',
    offlineLabel: 'छिटो गाइड (लाइभ AI उपलब्ध छैन)',
    fallbackDefault:
      'चिन्ता नगर्नुहोस्, हामी एक-एक चरण गर्नेछौं। अहिले लाइभ AI उपलब्ध छैन: कसैलाई पनि OTP, UPI PIN वा पासवर्ड नदिनुहोस्। पैसा गुमेको छ भने तुरुन्त 1930 मा कल गर्नुहोस् र गोल्डेन आवर खोल्नुहोस्। शंकास्पद सन्देश स्क्याम एक्स-रेमा जाँच गर्नुहोस्।',
    fallbackMoneyBack:
      'जति छिटो 1930 र आफ्नो बैंकको फ्रड लाइनमा कल गर्नुहुन्छ, पैसा फ्रिज हुने सम्भावना त्यति नै राम्रो हुन्छ। UTR नम्बर, UPI ID र स्क्रिनशट तयार राख्नुहोस् र उजुरी नम्बर लिनुहोस्।',
    fallbackTimer:
      '६० मिनेट केवल छिटो कदम चाल्ने मार्गदर्शन हो, अन्तिम समयसीमा होइन। अहिले पनि 1930 मा कल गर्न, बैंकलाई जानकारी दिन र cybercrime.gov.in मा उजुरी गर्न अति महत्वपूर्ण छ।',
    fallbackOtp:
      'शान्त रहनुहोस्। 1) बैंक/UPI एपमा कुनै अनधिकृत कारोबार हेर्नुहोस्, 2) बैंकमा कल गरेर UPI रोक्नुहोस् वा लिमिट घटाउनुहोस्, 3) इमेल र बैंकिङ पासवर्ड बदल्नुहोस्, 4) पैसा कटेको छ भने तुरुन्त 1930 मा कल गर्नुहोस्।',
    fallbackPortal:
      'cybercrime.gov.in मा जानुहोस् → Report Financial Fraud छान्नुहोस् (वा पहिले 1930 मा कल गर्नुहोस्)। UTR नम्बर, स्क्यामरको UPI ID, मिति/समय र स्क्रिनशट साथमा राख्नुहोस्।',
    fallbackPhone:
      '1) मोबाइल अपरेटरलाई भनी SIM ब्लक गर्नुहोस्, 2) android.com/find वा icloud.com/find बाट फोन लक गर्नुहोस्, 3) बैंकमा कल गरी UPI/बैंकिङ रोक्नुहोस्, 4) प्रहरी उजुरीपछि sancharsaathi.gov.in मा IMEI ब्लक गर्नुहोस्।',
  },
};

function makeWelcomeMessage(lang: LangCode): DisplayMessage {
  return {
    id: `welcome-${lang}`,
    role: 'assistant',
    content: CHAT_COPY[lang].welcome,
  };
}

function renderInlineMarkdown(line: string, lineKey: number): ReactNode[] {
  const parts: ReactNode[] = [];
  const tokenRe = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = tokenRe.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    if (match[1] !== undefined) {
      parts.push(
        <strong key={`${lineKey}-b-${tokenIdx++}`} className="font-bold">
          {match[1]}
        </strong>
      );
    } else if (match[2] !== undefined) {
      parts.push(
        <em key={`${lineKey}-i-${tokenIdx++}`} className="italic">
          {match[2]}
        </em>
      );
    }
    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex).replace(/\*\*/g, ''));
  }

  return parts;
}

function renderFormattedMessage(content: string): ReactNode {
  const lines = content.split('\n');
  return lines.map((rawLine, idx) => {
    const bulletMatch = rawLine.match(/^(\s*)[*-]\s+(.*)$/);
    const renderedLine = bulletMatch
      ? [bulletMatch[1] + '• ', ...renderInlineMarkdown(bulletMatch[2], idx)]
      : renderInlineMarkdown(rawLine, idx);

    return (
      <span key={idx}>
        {renderedLine}
        {idx < lines.length - 1 ? '\n' : null}
      </span>
    );
  });
}

function buildGentleFallback(question: string, lang: LangCode): string {
  const c = CHAT_COPY[lang];
  const q = question.toLowerCase();

  if (
    q.includes('money back') ||
    q.includes('refund') ||
    q.includes('recover') ||
    q.includes('वापस') ||
    q.includes('फिर्ता') ||
    q.includes('ಮರಳಿ')
  ) {
    return c.fallbackMoneyBack;
  }

  if (
    q.includes('60') ||
    q.includes('timer') ||
    q.includes('late') ||
    q.includes('passed') ||
    q.includes('hour') ||
    q.includes('घंटे') ||
    q.includes('घण्टा') ||
    q.includes('ಗಂಟೆ')
  ) {
    return c.fallbackTimer;
  }

  if (q.includes('otp') || q.includes('pin') || q.includes('cvv')) {
    return c.fallbackOtp;
  }

  if (
    q.includes('cybercrime') ||
    q.includes('portal') ||
    q.includes('file') ||
    q.includes('complaint') ||
    q.includes('report') ||
    q.includes('शिकायत') ||
    q.includes('उजुरी') ||
    q.includes('ದೂರು')
  ) {
    return c.fallbackPortal;
  }

  if (
    q.includes('lost') ||
    q.includes('stolen') ||
    q.includes('phone') ||
    q.includes('खो') ||
    q.includes('हरायो') ||
    q.includes('ಕಳೆದಿದೆ')
  ) {
    return c.fallbackPhone;
  }

  return c.fallbackDefault;
}

export function SupportChatWidget() {
  const { lang, setLang } = useLanguage();
  const copy = CHAT_COPY[lang];

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<DisplayMessage[]>(() => {
    const saved = readStorage<DisplayMessage[]>(CHAT_STORAGE_KEY, []);
    return saved.length > 0 ? saved : [makeWelcomeMessage(lang)];
  });

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSentRef = useRef<{ text: string; at: number }>({ text: '', at: 0 });

  useEffect(() => {
    writeStorage(CHAT_STORAGE_KEY, messages.slice(-14));
  }, [messages]);

  // Keep the welcome message translated when user switches language
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id.startsWith('welcome')
        ? [makeWelcomeMessage(lang)]
        : prev
    );
  }, [lang]);

  const [viewportStyle, setViewportStyle] = useState<{ height?: string; top?: string }>({});

  useEffect(() => {
    if (!open || window.innerWidth >= 768) {
      setViewportStyle({});
      return undefined;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const updateViewport = () => {
      const vv = window.visualViewport;
      if (vv) {
        setViewportStyle({ height: `${vv.height}px`, top: `${vv.offsetTop}px` });
      }
    };
    updateViewport();
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('scroll', updateViewport);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('scroll', updateViewport);
      setViewportStyle({});
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      // Auto-focus only on desktop so mobile doesn't pop the keyboard over quick chips/replies
      if (window.innerWidth >= 768) {
        window.setTimeout(() => inputRef.current?.focus(), 180);
      }
    }
  }, [open, messages.length, isSending]);

  const sendText = async (raw: string) => {
    const text = raw.trim().slice(0, MAX_INPUT_LEN);
    if (!text || isSending) return;

    const now = Date.now();
    if (lastSentRef.current.text === text && now - lastSentRef.current.at < 3000) return;
    lastSentRef.current = { text, at: now };

    const userMsg: DisplayMessage = {
      id: `u-${now}`,
      role: 'user',
      content: text,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsSending(true);

    try {
      const apiPayload: ChatMessage[] = nextHistory
        .filter((m) => !m.id.startsWith('welcome') && !m.isOfflineFallback)
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      const reply = await sendChatMessage(apiPayload, lang);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: reply,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: buildGentleFallback(text, lang),
          isOfflineFallback: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendText(input);
  };

  const handleClear = () => {
    setMessages([makeWelcomeMessage(lang)]);
  };

  return (
    <div
      className={[
        'no-print flex flex-col items-end',
        open
          ? 'fixed inset-0 z-[100] md:inset-auto md:right-6 md:bottom-6 md:z-50'
          : 'fixed right-4 bottom-24 z-50 md:right-6 md:bottom-6',
      ].join(' ')}
    >
      <AnimatePresence>
        {open && (
          <motion.section
            key="support-chat-panel"
            role="dialog"
            aria-label="CyberFirstAid calm support chat"
            style={
              window.innerWidth < 768 && viewportStyle.height
                ? { height: viewportStyle.height, top: viewportStyle.top }
                : undefined
            }
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="fixed inset-x-0 top-0 z-[100] m-0 flex h-dvh w-full max-w-none flex-col overflow-hidden rounded-none border-0 bg-[#F4F8FB] shadow-none pointer-events-auto dark:bg-[#081522] md:static md:mb-3 md:h-[min(540px,calc(100dvh-8.5rem))] md:max-h-[min(540px,calc(100dvh-8.5rem))] md:w-[min(370px,calc(100vw-2rem))] md:rounded-3xl md:border md:border-[#DCE5EB] md:bg-white/95 md:shadow-2xl md:shadow-black/15 md:backdrop-blur-xl md:dark:border-[#30485A] md:dark:bg-[#102536]/95 md:dark:shadow-black/65"
          >
            {/* Header */}
            <div className="flex shrink-0 flex-col gap-2 border-b border-[#E5E5E0] bg-[#F6F6F4]/95 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 dark:border-white/[0.08] dark:bg-[#1C2027]/95 md:bg-[#F6F6F4]/90 md:py-3 md:dark:bg-[#1C2027]/92">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1A1D21] text-white shadow-xs dark:border dark:border-white/12 dark:bg-[#222730] dark:text-[#ECEEF2]">
                    <HeartHandshake className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-[#1A1D21] dark:text-[#ECEEF2]">
                      {copy.title}
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-[#5C636E] dark:text-[#9CA3AF]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#4F7A68] dark:bg-[#6FA695]" />
                      {copy.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={handleClear}
                    title="Start a new chat"
                    aria-label="Clear chat"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5C636E] transition hover:bg-black/5 hover:text-[#1A1D21] dark:text-[#969DA8] dark:hover:bg-white/10 dark:hover:text-[#E6E8EC]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close support chat"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5C636E] transition hover:bg-black/5 hover:text-[#1A1D21] dark:text-[#969DA8] dark:hover:bg-white/10 dark:hover:text-[#E6E8EC]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Language selector */}
              <div
                role="group"
                aria-label="Chat language"
                className="flex items-center gap-1 rounded-xl border border-[#E5E5E0] bg-white p-0.5 dark:border-white/8 dark:bg-white/5"
              >
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    title={opt.label}
                    onClick={() => setLang(opt.code)}
                    className={[
                      'flex-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition',
                      lang === opt.code
                        ? 'bg-[#1A1D21] text-white shadow-xs dark:bg-white/16 dark:text-[#E6E8EC]'
                        : 'text-[#5C636E] hover:text-[#1A1D21] dark:text-[#969DA8] dark:hover:text-[#E6E8EC]',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Messages */}
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 py-3.5">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={[
                        'max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap break-words',
                        isUser
                          ? 'rounded-br-md bg-[#1A1D21] text-white dark:bg-[#2F3A47] dark:text-[#E6E8EC]'
                          : 'rounded-bl-md border border-[#E5E5E0] bg-[#F6F6F4] text-[#1A1D21] dark:border-white/8 dark:bg-white/5 dark:text-[#E6E8EC]',
                      ].join(' ')}
                    >
                      {isUser ? msg.content : renderFormattedMessage(msg.content)}
                    </div>
                    {msg.isOfflineFallback && (
                      <span className="mt-1 px-1 text-[10px] font-medium text-[#7C5A28] dark:text-[#D9BA8A]">
                        {copy.offlineLabel}
                      </span>
                    )}
                  </div>
                );
              })}

              {isSending && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-[#E5E5E0] bg-[#F6F6F4] px-3.5 py-2.5 text-xs font-medium text-[#5C636E] dark:border-white/8 dark:bg-white/5 dark:text-[#969DA8]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4A6274] dark:text-[#7F9BB2]" />
                    <span>{copy.thinking}</span>
                  </div>
                </div>
              )}

              {/* Quick chips */}
              {messages.length <= 2 && !isSending && (
                <div className="pt-1">
                  <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wide text-[#8E95A0]">
                    {copy.commonDoubts}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {copy.quickDoubts.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => void sendText(chip)}
                        className="rounded-full border border-[#D8DDE2] bg-[#F6F6F4] px-2.5 py-1.5 text-left text-[11.5px] font-medium text-[#2F353D] transition hover:border-[#4A6274]/40 hover:bg-[#ECEEEB] active:scale-[0.98] dark:border-white/10 dark:bg-white/5 dark:text-[#C8D0DB] dark:hover:bg-white/10"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Soft safety note + urgent shortcut */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#E5E5E0]/80 bg-[#F6F6F4]/70 px-3.5 py-1.5 text-[10.5px] text-[#5C636E] dark:border-white/6 dark:bg-white/[0.02] dark:text-[#969DA8]">
              <span className="inline-flex items-center gap-1 truncate">
                <ShieldCheck className="h-3 w-3 shrink-0 text-[#4F7A68] dark:text-[#7AA896]" />
                {copy.safetyNote}
              </span>
              <a
                href="tel:1930"
                className="inline-flex shrink-0 items-center gap-1 font-bold text-[#9E3E39] hover:underline dark:text-[#D48A85]"
              >
                <PhoneCall className="h-3 w-3" />
                1930
              </a>
            </div>

            {/* Input bar */}
            <form
              onSubmit={handleSubmit}
              className="relative z-10 flex shrink-0 items-center gap-2 border-t border-[#E5E5E0] bg-white px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] pointer-events-auto dark:border-white/8 dark:bg-[#12151B] md:py-2.5"
            >
              <input
                ref={inputRef}
                type="text"
                name="chat-question"
                autoComplete="off"
                inputMode="text"
                readOnly={false}
                disabled={false}
                aria-label={copy.placeholder}
                maxLength={MAX_INPUT_LEN}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onClick={(e) => e.currentTarget.focus()}
                placeholder={copy.placeholder}
                className="min-h-[44px] min-w-0 flex-1 appearance-none rounded-xl border border-[#D4D6D2] bg-white px-3 text-base text-[#1A1D21] caret-[#1A1D21] placeholder:text-[#8E95A0] focus:border-[#4A6274] focus:ring-2 focus:ring-[#4A6274]/20 focus:outline-none dark:border-white/15 dark:bg-white/6 dark:text-[#E6E8EC] dark:caret-[#E6E8EC] dark:placeholder:text-[#7D8590] dark:focus:border-[#7F9BB2] md:text-sm"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                aria-label="Send message"
                className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#1A1D21] text-white shadow-xs transition hover:bg-[#2F353D] disabled:cursor-not-allowed disabled:opacity-40 active:scale-95 dark:border dark:border-white/12 dark:bg-[#222730] dark:text-[#ECEEF2] dark:hover:bg-[#2B313C]"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating robot launcher */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close Calm Support AI' : 'Open Calm Support AI'}
        title={open ? 'Close assistant' : 'Ask CyberFirstAid assistant'}
        className={[
          'group h-14 w-14 items-center justify-center rounded-full border border-black/10 bg-[#1A1D21] text-white shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-[#2F353D] active:scale-95 dark:border-white/14 dark:bg-[#1C2027] dark:text-[#ECEEF2] dark:shadow-black/60 dark:hover:bg-[#252A33]',
          open ? 'hidden md:flex' : 'flex',
        ].join(' ')}
      >
        {open ? <X className="h-6 w-6" /> : <Bot className="h-7 w-7 transition group-hover:scale-105" />}
      </button>
    </div>
  );
}
