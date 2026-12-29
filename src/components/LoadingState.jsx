import { Loader2 } from 'lucide-react';

export default function LoadingState({
  title = 'Loading company registry…',
  description = 'Parsing records and preparing the search index.',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-5xl space-y-6 px-4 py-12 sm:px-6"
    >
      <div className="flex flex-col items-center text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-2xs">
          <Loader2
            className="h-5 w-5 animate-spin text-brand-600"
            aria-hidden="true"
          />
        </div>
        <h2 className="mt-4 text-base font-semibold text-navy-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>

      {/* Lightweight skeleton placeholders */}
      <div className="space-y-3" aria-hidden="true">
        <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
          <div className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      </div>
    </div>
  );
}
