import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  HeartHandshake,
  Loader2,
  MessageCircleHeart,
  PhoneCall,
  RotateCcw,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { type ChatMessage, sendChatMessage } from '../services/api';
import { readStorage, writeStorage } from '../utils/storage';

const CHAT_STORAGE_KEY = 'cfa.supportChat.v1';
const MAX_INPUT_LEN = 800;

interface DisplayMessage extends ChatMessage {
  id: string;
  isOfflineFallback?: boolean;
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

const WELCOME_MESSAGE: DisplayMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    "You’re safe here, and you don’t have to figure this out alone. Take a slow breath — ask me any doubt and I’ll walk you through it calmly, one step at a time.",
};

const QUICK_DOUBTS = [
  'Will I get my money back?',
  'What if 60 minutes passed?',
  'I shared my OTP — what now?',
  'How do I file on cybercrime.gov.in?',
];

function buildGentleFallback(question: string): string {
  const q = question.toLowerCase();

  if (q.includes('money back') || q.includes('refund') || q.includes('recover')) {
    return "I know how stressful this feels. The sooner you call 1930 and alert your bank’s fraud line, the better the chance of freezing the money before it moves further. Keep your UTR number, UPI ID, and screenshot ready, and ask both 1930 and your bank for a complaint number. (Live AI is temporarily unreachable — this is a quick calm guide.)";
  }

  if (q.includes('60') || q.includes('timer') || q.includes('late') || q.includes('passed') || q.includes('hour')) {
    return "Please don’t lose hope — 60 minutes is only an urgency guide, never a deadline where everything is lost. It is still absolutely worth calling 1930, alerting your bank, and filing at cybercrime.gov.in right now. (Live AI is temporarily unreachable — this is a quick calm guide.)";
  }

  if (q.includes('otp') || q.includes('pin') || q.includes('cvv')) {
    return "It’s okay — scammers are trained to create panic, so don’t blame yourself. Right now: 1) Check your bank/UPI app for any unexpected debit, 2) Call your bank’s fraud line to temporarily block UPI or lower your daily limit, 3) Change your email and banking passwords, and 4) If any money moved, call 1930 immediately. (Live AI is temporarily unreachable — this is a quick calm guide.)";
  }

  if (q.includes('cybercrime') || q.includes('portal') || q.includes('file') || q.includes('complaint')) {
    return "To file calmly: visit cybercrime.gov.in → select 'Report Financial Fraud' (or call 1930 first so they help log it). Keep your UTR / Transaction ID, scammer UPI ID, date/time, and payment screenshot handy. You can also use Golden Hour’s On-Call Mode to read everything easily. (Live AI is temporarily unreachable — this is a quick calm guide.)";
  }

  if (q.includes('lost') || q.includes('stolen') || q.includes('phone')) {
    return "Take it one step at a time: 1) Block your SIM with your mobile operator so no OTPs can be read, 2) Lock your phone using android.com/find or icloud.com/find, 3) Call your bank to pause UPI/banking, and 4) Block your IMEI on sancharsaathi.gov.in after filing a police complaint. (Live AI is temporarily unreachable — this is a quick calm guide.)";
  }

  return "I hear you, and we’ll take this step by step. Live AI couldn’t be reached just now, so here’s the safest immediate path: never share any OTP, UPI PIN, or password with anyone. If money was lost, call 1930 right away and open Golden Hour. If you have a suspicious message, paste it into Scam X-Ray to check for red flags.";
}

export function SupportChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<DisplayMessage[]>(() => {
    const saved = readStorage<DisplayMessage[]>(CHAT_STORAGE_KEY, []);
    return saved.length > 0 ? saved : [WELCOME_MESSAGE];
  });

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSentRef = useRef<{ text: string; at: number }>({ text: '', at: 0 });

  useEffect(() => {
    writeStorage(CHAT_STORAGE_KEY, messages.slice(-14));
  }, [messages]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => inputRef.current?.focus(), 180);
    }
  }, [open, messages.length, isSending]);

  const sendText = async (raw: string) => {
    const text = raw.trim().slice(0, MAX_INPUT_LEN);
    if (!text || isSending) return;

    // Prevent accidental duplicate API calls within 3 seconds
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
        .filter((m) => m.id !== 'welcome' && !m.isOfflineFallback)
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      const reply = await sendChatMessage(apiPayload);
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
          content: buildGentleFallback(text),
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
    setMessages([WELCOME_MESSAGE]);
  };

  return (
    <div className="no-print fixed right-4 bottom-24 z-50 flex flex-col items-end md:right-6 md:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.section
            key="support-chat-panel"
            role="dialog"
            aria-label="CyberFirstAid calm support chat"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="mb-3 flex max-h-[min(520px,calc(100dvh-8.5rem))] h-[min(520px,calc(100dvh-8.5rem))] w-[min(365px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/20 pointer-events-auto dark:border-white/15 dark:bg-[#111827] dark:shadow-black/60"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-gradient-to-r from-sky-50 via-white to-teal-50/70 px-4 py-3 dark:border-white/10 dark:from-sky-950/50 dark:via-[#111827] dark:to-teal-950/40">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs dark:bg-teal-600">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                    Calm Support AI
                  </p>
                  <p className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse-soft" />
                    Here to help you feel safe
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleClear}
                  title="Start a new chat"
                  aria-label="Clear chat"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close support chat"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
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
                          ? 'rounded-br-md bg-slate-900 text-white dark:bg-sky-600 dark:text-white'
                          : 'rounded-bl-md border border-slate-200/80 bg-slate-50 text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-slate-100',
                      ].join(' ')}
                    >
                      {isUser ? msg.content : renderFormattedMessage(msg.content)}
                    </div>
                    {msg.isOfflineFallback && (
                      <span className="mt-1 px-1 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                        Quick calm guide (live AI unavailable)
                      </span>
                    )}
                  </div>
                );
              })}

              {isSending && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600 dark:text-teal-400" />
                    <span>Thinking carefully…</span>
                  </div>
                </div>
              )}

              {/* Quick chips when user hasn't asked much yet */}
              {messages.length <= 2 && !isSending && (
                <div className="pt-1">
                  <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-400">
                    Common doubts
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_DOUBTS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => void sendText(chip)}
                        className="rounded-full border border-teal-200 bg-teal-50/70 px-2.5 py-1.5 text-left text-[11.5px] font-semibold text-teal-900 transition hover:bg-teal-100 active:scale-[0.98] dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-200 dark:hover:bg-teal-500/25"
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
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-3.5 py-1.5 text-[10.5px] text-slate-500 dark:border-white/5 dark:bg-white/[0.03] dark:text-slate-400">
              <span className="inline-flex items-center gap-1 truncate">
                <ShieldCheck className="h-3 w-3 shrink-0 text-teal-600 dark:text-teal-400" />
                Never share OTP, PIN, or passwords
              </span>
              <a
                href="tel:1930"
                className="inline-flex shrink-0 items-center gap-1 font-bold text-red-600 hover:underline dark:text-red-400"
              >
                <PhoneCall className="h-3 w-3" />
                1930
              </a>
            </div>

            {/* Input bar */}
            <form
              onSubmit={handleSubmit}
              className="relative z-10 flex shrink-0 items-center gap-2 border-t border-slate-200/80 bg-white px-3 py-2.5 pointer-events-auto dark:border-white/10 dark:bg-[#0B0F17]"
            >
              <input
                ref={inputRef}
                type="text"
                name="chat-question"
                autoComplete="off"
                inputMode="text"
                readOnly={false}
                disabled={false}
                aria-label="Type your question"
                maxLength={MAX_INPUT_LEN}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onClick={(e) => e.currentTarget.focus()}
                placeholder="Ask any doubt softly…"
                className="min-h-[44px] min-w-0 flex-1 appearance-none rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 caret-teal-700 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none dark:border-white/20 dark:bg-white/10 dark:text-white dark:caret-teal-300 dark:placeholder:text-slate-400 dark:focus:border-teal-400"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                aria-label="Send message"
                className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-45 active:scale-95 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating launcher pill */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close Calm Support AI' : 'Open Calm Support AI'}
        className="group inline-flex h-13 items-center gap-2 rounded-full border border-teal-500/30 bg-teal-700 px-4 text-sm font-bold text-white shadow-lg shadow-teal-900/25 transition hover:-translate-y-0.5 hover:bg-teal-800 active:scale-95 dark:bg-teal-600 dark:shadow-black/50 dark:hover:bg-teal-500"
      >
        {open ? (
          <>
            <X className="h-5 w-5" />
            <span className="hidden sm:inline">Close</span>
          </>
        ) : (
          <>
            <MessageCircleHeart className="h-5 w-5" />
            <span>Need help? Ask me</span>
          </>
        )}
      </button>
    </div>
  );
}
