import { Check, SearchX } from 'lucide-react';
import ExampleQueries from './ExampleQueries.jsx';

export default function EmptyState({
  dataset,
  title = 'No matching companies',
  description = 'No records in the dataset matched your current search criteria.',
  hints = [],
  actionLabel,
  onAction,
  showSuggestions = false,
  onSelectSuggestion,
}) {
  return (
    <div className="animate-fade-in bg-white px-6 py-12 text-center sm:px-8 sm:py-14">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F6F8FB] text-[#68788C]">
        <SearchX className="h-5 w-5" aria-hidden="true" />
      </div>

      <h2 className="mt-4 font-heading text-base font-semibold text-[#10243A]">{title}</h2>
      <p className="mx-auto mt-1 max-w-lg text-sm leading-relaxed text-[#68788C]">
        {description}
      </p>

      {hints.length > 0 ? (
        <ul className="mx-auto mt-5 max-w-md space-y-1.5 rounded-lg border border-[#E2E8F0] bg-[#F6F8FB] px-4 py-3.5 text-left text-xs text-[#172B45]">
          {hints.map((hint) => (
            <li key={hint} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#07885E]" aria-hidden="true" />
              <span className="leading-relaxed">{hint}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center rounded-md bg-[#315FCE] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#264EB0] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/30 focus:ring-offset-1"
        >
          {actionLabel}
        </button>
      ) : null}

      {showSuggestions && onSelectSuggestion ? (
        <div className="mt-6 flex justify-center border-t border-[#E2E8F0] pt-5">
          <ExampleQueries
            dataset={dataset}
            label="Try:"
            onSelect={onSelectSuggestion}
          />
        </div>
      ) : null}
    </div>
  );
}
