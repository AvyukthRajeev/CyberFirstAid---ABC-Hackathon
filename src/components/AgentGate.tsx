import { type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, RotateCcw } from 'lucide-react';
import './AgentGate.css';

export interface AgentGateOption {
  id: string;
  label: string;
  icon: ReactNode;
  actionLabel: string;
  settledTitle: string;
  settledDescription: string;
  onConfirm: () => void;
}

interface AgentGateProps {
  title: string;
  description: string;
  options: AgentGateOption[];
  defaultOptionId?: string;
  folderColor?: string;
  accentColor?: string;
  secondaryLabel?: string;
  onSecondary?: () => void;
  duration?: number;
  className?: string;
}

export default function AgentGate({
  title,
  description,
  options,
  defaultOptionId,
  folderColor = '#ffbf4a',
  accentColor = '#0f766e',
  secondaryLabel = 'Reset',
  onSecondary,
  duration = 320,
  className = '',
}: AgentGateProps) {
  const [selectedId, setSelectedId] = useState(defaultOptionId ?? options[0]?.id ?? '');
  const [settledOption, setSettledOption] = useState<AgentGateOption | null>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const reduce = useReducedMotion();
  const shouldFocus = useRef(false);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.id === selectedId)
  );
  const activeOption = options[selectedIndex] ?? options[0];
  const settled = settledOption !== null;

  const time = reduce ? 0 : Math.max(duration, 0) / 1000;
  const spring = time ? { type: 'spring' as const, duration: time, bounce: 0.12 } : { duration: 0 };
  const fade = { duration: time * 0.55 };

  useLayoutEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    const target = groupRef.current?.querySelector<HTMLElement>(
      settled ? '[aria-label="Undo action"]' : '[aria-checked="true"]'
    );
    (target ?? groupRef.current)?.focus({ preventScroll: true });
  }, [settled]);

  const handleConfirm = () => {
    if (!activeOption) return;
    shouldFocus.current = true;
    activeOption.onConfirm();
    setSettledOption(activeOption);
  };

  const handleUndo = () => {
    shouldFocus.current = true;
    setSettledOption(null);
  };

  const handleCycle = (nextIdx: number) => {
    const next = options[(nextIdx + options.length) % options.length];
    if (!next) return;
    setSelectedId(next.id);
    groupRef.current?.querySelector<HTMLElement>(`[data-gate-opt="${next.id}"]`)?.focus();
  };

  return (
    <div
      ref={groupRef}
      className={`agent-gate no-print ${className}`}
      role="group"
      tabIndex={-1}
      aria-labelledby={titleId}
      style={
        {
          '--ag-folder': folderColor,
          '--ag-accent': accentColor,
        } as React.CSSProperties
      }
    >
      <div className="agent-gate__header">
        <div className="agent-gate__art" aria-hidden="true">
          <motion.svg
            width="48"
            height="48"
            viewBox="0 0 52 52"
            initial={false}
            animate={{ rotate: settled ? 0 : -5 }}
            transition={spring}
          >
            <path
              fill="currentColor"
              d="M4 13a5 5 0 015-5h10c4 0 4 5 8 5h16a5 5 0 015 5v21a5 5 0 01-5 5H9a5 5 0 01-5-5Z"
            />
            <path
              fill="#000"
              opacity=".16"
              d="M4 13a5 5 0 015-5h10c4 0 4 5 8 5h16a5 5 0 015 5v21a5 5 0 01-5 5H9a5 5 0 01-5-5Z"
            />
            <motion.g
              initial={false}
              animate={{
                y: settled ? 2 : selectedIndex === 0 ? 0 : selectedIndex === 1 ? -4 : -6,
                rotate: settled ? 0 : selectedIndex === 0 ? -3 : selectedIndex === 1 ? 4 : 8,
              }}
              transition={spring}
            >
              <rect
                x="8"
                y="16"
                width="36"
                height="24"
                rx="3"
                fill="#ffefc9"
                transform="rotate(-4 26 28)"
              />
              <rect
                x="10"
                y="15"
                width="33"
                height="23"
                rx="3"
                fill="white"
                transform="rotate(5 26 27)"
              />
              <path d="M15 19h12m-12 3h19" stroke="#cbcbd0" strokeLinecap="round" />
            </motion.g>
            <motion.path
              initial={false}
              animate={{ scaleY: settled ? 1.24 : selectedIndex === 0 ? 1 : 0.92 }}
              transition={spring}
              style={{ originY: 1 }}
              fill="currentColor"
              d="M3 25a4 4 0 014-4h13c4 0 4-3 8-3h17a4 4 0 014 4l-1.6 17a6 6 0 01-6 5H10.6a6 6 0 01-6-5Z"
            />
          </motion.svg>

          <AnimatePresence initial={false}>
            {settled && (
              <motion.span
                className="agent-gate__seal"
                style={{ background: '#149766' }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={spring}
              >
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="agent-gate__copy" role="status" aria-atomic="true">
          <motion.div
            key={settledOption?.id ?? 'ask'}
            initial={reduce || !shouldFocus.current ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={fade}
          >
            <div className="agent-gate__title" id={titleId}>
              {settledOption ? settledOption.settledTitle : title}
            </div>
            <div className="agent-gate__description">
              {settledOption ? settledOption.settledDescription : description}
            </div>
          </motion.div>
        </div>

        {settled && (
          <motion.button
            type="button"
            className="agent-gate__tap agent-gate__undo"
            aria-label="Undo action"
            title="Choose another option"
            onClick={handleUndo}
            initial={{ opacity: 0, rotate: reduce ? 0 : 40 }}
            animate={{ opacity: 1, rotate: 0 }}
            transition={spring}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </motion.button>
        )}
      </div>

      <motion.div
        initial={false}
        animate={{ height: settled ? 0 : 'auto', opacity: settled ? 0 : 1 }}
        transition={{ ...spring, opacity: fade }}
        className="agent-gate__clip"
        aria-hidden={settled}
      >
        <div role="radiogroup" aria-label={title} className="agent-gate__switch">
          <motion.div
            className="agent-gate__selection"
            aria-hidden="true"
            initial={false}
            animate={{ x: `${selectedIndex * 100}%` }}
            transition={spring}
          />
          {options.map((option, idx) => {
            const isChecked = option.id === activeOption?.id;
            return (
              <button
                type="button"
                key={option.id}
                role="radio"
                data-gate-opt={option.id}
                aria-checked={isChecked}
                tabIndex={isChecked ? 0 : -1}
                className="agent-gate__tap agent-gate__option"
                onClick={() => setSelectedId(option.id)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    handleCycle(idx + 1);
                  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    handleCycle(idx - 1);
                  } else if (e.key === 'Home') {
                    e.preventDefault();
                    handleCycle(0);
                  } else if (e.key === 'End') {
                    e.preventDefault();
                    handleCycle(options.length - 1);
                  }
                }}
              >
                {option.icon}
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>

        <div className="agent-gate__actions">
          <button
            type="button"
            className="agent-gate__tap agent-gate__secondary"
            onClick={() => {
              if (onSecondary) {
                onSecondary();
              } else {
                setSelectedId(defaultOptionId ?? options[0]?.id ?? '');
              }
            }}
          >
            {secondaryLabel}
          </button>
          <button
            type="button"
            className="agent-gate__tap agent-gate__primary"
            onClick={handleConfirm}
          >
            {activeOption?.icon}
            <span>{activeOption?.actionLabel}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
