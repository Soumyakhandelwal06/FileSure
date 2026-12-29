import { BookOpen, ShieldCheck } from 'lucide-react';

export default function Header({
  totalCompanies = 0,
  onOpenGuide,
  onResetHome,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={onResetHome}
          className="group flex items-center gap-2.5 rounded-lg text-left focus:outline-none focus:ring-2 focus:ring-brand-200"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-white shadow-xs transition group-hover:bg-navy-800">
            <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="flex items-baseline gap-1">
            <span className="text-[17px] font-bold tracking-tight text-navy-900">
              FileSure
            </span>
            <span className="hidden text-xs font-medium text-slate-400 sm:inline">
              .in
            </span>
          </span>
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2">
          {totalCompanies > 0 ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 tabular-nums md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              {totalCompanies.toLocaleString('en-IN')} indexed records
            </span>
          ) : null}

          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-navy-900 focus:outline-none focus:ring-2 focus:ring-brand-200 sm:text-sm"
          >
            <BookOpen className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>Search guide</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
