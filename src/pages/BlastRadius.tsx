import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Clock,
  Fingerprint,
  Landmark,
  Mail,
  MessageCircle,
  Radar,
  RotateCcw,
  Share2,
  ShoppingBag,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useLanguage } from '../context/LanguageContext';
import { readStorage, writeStorage } from '../utils/storage';

const BLAST_STORAGE_KEY = 'cfa.blastRadius.v2';

const PHONE_ITEMS = [
  {
    id: 'sim',
    order: 1,
    label: 'SIM / mobile number',
    reason: 'Your OTPs arrive here. Ask your operator to block it.',
    icon: Smartphone,
    urgent: true,
  },
  {
    id: 'banking',
    order: 2,
    label: 'Banking apps',
    reason: 'Direct access to your money. Ask your bank to block mobile banking.',
    icon: Landmark,
    urgent: true,
  },
  {
    id: 'upi',
    order: 3,
    label: 'PhonePe / Google Pay / Paytm',
    reason: 'Can send money instantly. Block UPI.',
    icon: Wallet,
    urgent: true,
  },
  {
    id: 'email',
    order: 4,
    label: 'Gmail / email',
    reason: 'Can reset the passwords of your other accounts.',
    icon: Mail,
    urgent: false,
  },
  {
    id: 'whatsapp',
    order: 5,
    label: 'WhatsApp',
    reason: 'Someone could pose as you and ask contacts for money.',
    icon: MessageCircle,
    urgent: false,
  },
  {
    id: 'digilocker',
    order: 6,
    label: 'DigiLocker / ID photos',
    reason: 'Your ID could be misused.',
    icon: Fingerprint,
    urgent: false,
  },
  {
    id: 'shopping',
    order: 7,
    label: 'Shopping apps',
    reason: 'Saved cards could be used.',
    icon: ShoppingBag,
    urgent: false,
  },
  {
    id: 'social',
    order: 8,
    label: 'Instagram / Facebook',
    reason: 'Can be used to scam your followers.',
    icon: Share2,
    urgent: false,
  },
];

interface SavedBlastV2 {
  selectedIds: string[];
  showResult: boolean;
  lockedIds: string[];
}

export default function BlastRadius() {
  const { t } = useLanguage();
  const [state, setState] = useState<SavedBlastV2>(() =>
    readStorage<SavedBlastV2>(BLAST_STORAGE_KEY, {
      selectedIds: ['sim', 'banking', 'upi', 'email', 'whatsapp'],
      showResult: false,
      lockedIds: [],
    })
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    writeStorage(BLAST_STORAGE_KEY, state);
  }, [state]);

  const toggleSelect = (id: string) => {
    setErrorMsg(null);
    setState((prev) => {
      const exists = prev.selectedIds.includes(id);
      const selectedIds = exists
        ? prev.selectedIds.filter((item) => item !== id)
        : [...prev.selectedIds, id];
      return { ...prev, selectedIds };
    });
  };

  const toggleLocked = (id: string) => {
    setState((prev) => {
      const exists = prev.lockedIds.includes(id);
      const lockedIds = exists
        ? prev.lockedIds.filter((item) => item !== id)
        : [...prev.lockedIds, id];
      return { ...prev, lockedIds };
    });
  };

  const handleShowLockOrder = () => {
    if (state.selectedIds.length === 0) {
      setErrorMsg('Select at least one item.');
      return;
    }
    setErrorMsg(null);
    setState((prev) => ({ ...prev, showResult: true }));
  };

  const handleReset = () => {
    setErrorMsg(null);
    setState({ selectedIds: [], showResult: false, lockedIds: [] });
  };

  const orderedSelected = PHONE_ITEMS.filter((item) =>
    state.selectedIds.includes(item.id)
  );

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title={t.brTitle}
        subtitle={t.brSub}
        right={
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.brReset}</span>
          </button>
        }
      />

      <main className="grid flex-1 grid-cols-1 items-start gap-5 px-4 pt-4 pb-10 md:px-6 md:pt-5 lg:grid-cols-12 lg:gap-6">
        {/* Left column: Selector cards */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" aria-label="Phone apps">
            {PHONE_ITEMS.map((item) => {
              const Icon = item.icon;
              const selected = state.selectedIds.includes(item.id);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleSelect(item.id)}
                  className={[
                    'flex min-h-[68px] items-center gap-3 rounded-2xl border p-3.5 text-left backdrop-blur-md transition active:scale-[0.98]',
                    selected
                      ? 'border-teal-700 bg-teal-700/90 text-white shadow-sm dark:border-red-500/80 dark:bg-red-600/85'
                      : 'border-slate-200/80 bg-white/45 text-slate-900 hover:border-teal-500/50 hover:bg-white/65 dark:border-[#30485A]/80 dark:bg-[#1B3041]/40 dark:text-white dark:hover:border-[#43D9C3]/55 dark:hover:bg-[#174C4D]/45',
                  ].join(' ')}
                >
                  <div
                    className={[
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                      selected
                        ? 'bg-white/15 text-white'
                        : 'bg-slate-100/80 text-slate-700 dark:bg-white/10 dark:text-slate-200',
                    ].join(' ')}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="flex-1 text-sm font-bold leading-snug">{item.label}</span>
                  <span
                    className={[
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                      selected ? 'border-white bg-white text-slate-900' : 'border-slate-300',
                    ].join(' ')}
                  >
                    {selected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                </button>
              );
            })}
          </section>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-800"
            >
              {errorMsg}
            </p>
          )}

          <button
            type="button"
            onClick={handleShowLockOrder}
            className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98]"
          >
            <Radar className="h-5 w-5" />
            <span>Show my lock order</span>
          </button>
        </div>

        {/* Right column: Ordered lock list */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-6">
          {!state.showResult ? (
            <section className="hidden flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 p-12 text-center dark:border-white/15 dark:bg-white/5 lg:flex">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300">
                <Radar className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                Lock these first
              </h2>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Select what you use on the left, then click <strong>Show my lock order</strong> to
                get a prioritized top-to-bottom checklist.
              </p>
            </section>
          ) : orderedSelected.length === 0 ? (
            <section className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-950">
              Select at least one item.
            </section>
          ) : (
            <section
              aria-live="polite"
              className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#111827] sm:p-5"
            >
              <div className="mb-3">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Lock these first
                </h2>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Go from top to bottom.
                </p>
              </div>

              <ol className="space-y-2.5">
                {orderedSelected.map((item, idx) => {
                  const locked = state.lockedIds.includes(item.id);
                  const Icon = item.icon;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => toggleLocked(item.id)}
                        className={[
                          'flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition active:scale-[0.99]',
                          locked
                            ? 'border-teal-200 bg-teal-50/70'
                            : item.urgent
                            ? 'border-red-200 bg-red-50/30 hover:bg-red-50/60'
                            : 'border-slate-200/80 bg-white/40 hover:bg-white/60 dark:border-[#30485A]/70 dark:bg-[#1B3041]/35 dark:hover:bg-[#174C4D]/40',
                        ].join(' ')}
                      >
                        <span
                          className={[
                            'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold',
                            locked
                              ? 'bg-teal-700 text-white'
                              : item.urgent
                              ? 'bg-red-600 text-white'
                              : 'bg-slate-900 text-white',
                          ].join(' ')}
                        >
                          {locked ? <Check className="h-4 w-4 stroke-[3]" /> : idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4 shrink-0 text-slate-600" />
                            <p
                              className={[
                                'text-sm font-bold',
                                locked
                                  ? 'text-teal-900 line-through decoration-teal-700 decoration-2 dark:text-teal-200 dark:decoration-teal-200'
                                  : 'text-slate-900',
                              ].join(' ')}
                            >
                              {item.label}
                            </p>
                          </div>
                          <p className="mt-1 text-xs leading-snug text-slate-600">{item.reason}</p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>

              <Link
                to="/golden-hour"
                className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 text-sm font-extrabold text-white transition hover:bg-red-700 active:scale-[0.98]"
              >
                <Clock className="h-4 w-4" />
                <span>Already paid? Start Golden Hour</span>
              </Link>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
