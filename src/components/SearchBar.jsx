import { forwardRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';

const SearchBar = forwardRef(function SearchBar(
  {
    value,
    onChange,
    onSubmit,
    placeholder = 'Search name, previous name, or CIN…',
  },
  ref
) {
  const handleFormSubmit = (event) => {
    event.preventDefault();
    onSubmit?.(value);
  };

  return (
    <form onSubmit={handleFormSubmit} role="search" className="w-full">
      <label htmlFor="company-search-input" className="sr-only">
        Search Indian companies by registered name, previous name, or CIN
      </label>

      <div className="registry-search-shell flex items-center rounded-lg border border-[#CBD5E1] bg-white p-1.5">
        <div className="flex h-11 w-10 shrink-0 items-center justify-center text-[#315FCE] sm:h-12 sm:w-11">
          <Search className="h-[19px] w-[19px]" aria-hidden="true" />
        </div>

        <input
          ref={ref}
          id="company-search-input"
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck="false"
          className="h-11 min-w-0 flex-1 bg-transparent pr-2 text-[15px] text-[#172B45] placeholder:text-[#68788C] focus:outline-none sm:h-12 sm:text-[15.5px]"
        />

        <div className="flex shrink-0 items-center gap-1.5 pr-0.5">
          <AnimatePresence mode="wait" initial={false}>
            {value ? (
              <motion.button
                key="clear-btn"
                type="button"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ duration: 0.14 }}
                onClick={() => onChange('')}
                aria-label="Clear search query"
                className="flex h-9 w-9 items-center justify-center rounded-md text-[#68788C] transition-colors hover:bg-[#F6F8FB] hover:text-[#172B45] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/25"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </motion.button>
            ) : (
              <motion.kbd
                key="shortcut-kbd"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                aria-hidden="true"
                className="hidden h-6.5 items-center rounded border border-[#E2E8F0] bg-[#F6F8FB] px-2 font-mono text-[11px] font-medium text-[#68788C] sm:inline-flex"
              >
                /
              </motion.kbd>
            )}
          </AnimatePresence>

          <motion.button
            type="submit"
            whileHover={{ y: -0.5 }}
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.12 }}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-md bg-[#315FCE] px-5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(49,95,206,0.28)] transition-colors duration-150 hover:bg-[#264EB0] active:bg-[#1E4098] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/35 focus:ring-offset-1 sm:h-12 sm:px-6"
          >
            Search
          </motion.button>
        </div>
      </div>
    </form>
  );
});

export default SearchBar;
