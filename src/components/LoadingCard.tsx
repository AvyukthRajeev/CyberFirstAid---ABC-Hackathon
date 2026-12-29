import { Loader2 } from 'lucide-react';

interface LoadingCardProps {
  title: string;
  subtitle?: string;
}

export function LoadingCard({ title, subtitle }: LoadingCardProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-slate-800" />
        </div>
      </div>
    </div>
  );
}
