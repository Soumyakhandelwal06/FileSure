import { Check, SearchX } from 'lucide-react';
import ExampleQueries from './ExampleQueries.jsx';

export default function EmptyState({
  title = 'No matching companies',
  description = 'No records in the dataset matched your current search criteria.',
  hints = [],
  actionLabel,
  onAction,
  showSuggestions = false,
  onSelectSuggestion,
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-10 text-center shadow-2xs sm:px-8 sm:py-12">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
        <SearchX className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-navy-900">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-slate-600">
        {description}
      </p>

      {hints.length > 0 ? (
        <ul className="mx-auto mt-5 max-w-md space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3.5 text-left text-xs text-slate-600">
          {hints.map((hint) => (
            <li key={hint} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
              <span>{hint}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-700 focus:ring-offset-2"
        >
          {actionLabel}
        </button>
      ) : null}

      {showSuggestions && onSelectSuggestion ? (
        <div className="mt-7 border-t border-slate-100 pt-5">
          <ExampleQueries label="Try:" onSelect={onSelectSuggestion} />
        </div>
      ) : null}
    </div>
  );
}
