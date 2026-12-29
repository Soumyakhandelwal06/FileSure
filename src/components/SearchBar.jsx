import { forwardRef } from 'react';
import { Search, X } from 'lucide-react';

const SearchBar = forwardRef(function SearchBar(
  {
    value,
    onChange,
    placeholder = 'Enter company name, former name, or 21-digit CIN…',
  },
  ref
) {
  return (
    <div className="relative">
      <label htmlFor="company-search-input" className="sr-only">
        Search Indian companies by current name, previous name, or CIN
      </label>

      <Search
        className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-400 sm:left-5"
        aria-hidden="true"
      />

      <input
        ref={ref}
        id="company-search-input"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck="false"
        className="w-full rounded-xl border border-slate-300 bg-white py-3.5 pr-12 pl-12 text-[15px] text-slate-900 shadow-sm transition placeholder:text-slate-400 hover:border-slate-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-100 sm:py-4 sm:pr-20 sm:pl-13 sm:text-base"
      />

      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search query"
          className="absolute top-1/2 right-2.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-200 sm:right-3"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      ) : (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-400 sm:inline-flex"
        >
          /
        </kbd>
      )}
    </div>
  );
});

export default SearchBar;
