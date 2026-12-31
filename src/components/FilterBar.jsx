import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, RotateCcw, X } from 'lucide-react';

export default function FilterBar({
  states = [],
  statuses = [],
  stateFacets = [],
  statusFacets = [],
  selectedState,
  selectedStatus,
  onStateChange,
  onStatusChange,
  onClearFilters,
  sortBy,
  onSortChange,
  resultCount = 0,
  hiddenByFiltersCount = 0,
  queryLabel = '',
}) {
  const stateOptions =
    stateFacets.length > 0
      ? stateFacets
      : states.map((value) => ({ value, count: null }));

  const statusOptions =
    statusFacets.length > 0
      ? statusFacets
      : statuses.map((value) => ({ value, count: null }));

  const totalStatesCount =
    stateFacets.length > 0
      ? stateFacets.reduce((sum, entry) => sum + entry.count, 0)
      : null;

  const totalStatusesCount =
    statusFacets.length > 0
      ? statusFacets.reduce((sum, entry) => sum + entry.count, 0)
      : null;

  const hasFilters = Boolean(selectedState || selectedStatus);

  return (
    <div className="border-b border-[#E2E8F0] bg-white px-4 py-3.5 sm:px-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Result count + inline State / Status filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="text-[13.5px] text-[#68788C] tabular-nums sm:border-r sm:border-[#E2E8F0] sm:pr-4"
          >
            <span className="font-semibold text-[#10243A]">
              {resultCount.toLocaleString('en-IN')}
            </span>{' '}
            {resultCount === 1 ? 'company' : 'companies'}
            {queryLabel ? (
              <span className="ml-1 hidden xl:inline">
                for <span className="font-medium text-[#172B45]">&ldquo;{queryLabel}&rdquo;</span>
              </span>
            ) : null}
            {hiddenByFiltersCount > 0 ? (
              <span className="ml-1.5 text-xs text-[#68788C]">
                ({hiddenByFiltersCount} filtered out)
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:flex sm:items-center">
            <div className="relative">
              <label htmlFor="state-filter" className="sr-only">
                Filter by State or UT
              </label>
              <select
                id="state-filter"
                value={selectedState}
                onChange={(e) => onStateChange(e.target.value)}
                className="w-full appearance-none rounded-md border border-[#E2E8F0] bg-[#F6F8FB] py-2 pr-8 pl-3 text-[12.5px] font-medium text-[#172B45] transition-colors duration-150 hover:border-[#5B8DEF] hover:bg-white focus:border-[#315FCE] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#315FCE]/15 sm:w-auto sm:min-w-[180px]"
              >
                <option value="">
                  State / UT: All{totalStatesCount !== null ? ` (${totalStatesCount})` : ''}
                </option>
                {stateOptions.map(({ value, count }) => (
                  <option key={value} value={value}>
                    {value}
                    {count !== null ? ` (${count})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#68788C]"
                aria-hidden="true"
              />
            </div>

            <div className="relative">
              <label htmlFor="status-filter" className="sr-only">
                Filter by Company Status
              </label>
              <select
                id="status-filter"
                value={selectedStatus}
                onChange={(e) => onStatusChange(e.target.value)}
                className="w-full appearance-none rounded-md border border-[#E2E8F0] bg-[#F6F8FB] py-2 pr-8 pl-3 text-[12.5px] font-medium text-[#172B45] transition-colors duration-150 hover:border-[#5B8DEF] hover:bg-white focus:border-[#315FCE] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#315FCE]/15 sm:w-auto sm:min-w-[172px]"
              >
                <option value="">
                  Status: All{totalStatusesCount !== null ? ` (${totalStatusesCount})` : ''}
                </option>
                {statusOptions.map(({ value, count }) => (
                  <option key={value} value={value}>
                    {value}
                    {count !== null ? ` (${count})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#68788C]"
                aria-hidden="true"
              />
            </div>

            <AnimatePresence initial={false}>
              {hasFilters ? (
                <motion.button
                  key="clear-filters"
                  type="button"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.14 }}
                  onClick={onClearFilters}
                  className="inline-flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-[#68788C] transition-colors hover:bg-[#EFF5FD] hover:text-[#315FCE] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/20"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Clear all
                </motion.button>
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: Sort control */}
        <div className="flex items-center justify-between gap-2 lg:justify-end">
          <label htmlFor="sort-select" className="text-xs font-medium text-[#68788C]">
            Sort by
          </label>
          <div className="relative">
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="appearance-none rounded-md border border-[#E2E8F0] bg-white py-2 pr-8 pl-3 text-[12.5px] font-medium text-[#172B45] transition-colors duration-150 hover:border-[#5B8DEF] focus:border-[#315FCE] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/15"
            >
              <option value="relevance">Relevance</option>
              <option value="name">Name (A–Z)</option>
              <option value="name_desc">Name (Z–A)</option>
              <option value="newest">Newest incorporated</option>
              <option value="oldest">Oldest incorporated</option>
              <option value="capital_desc">Highest capital</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#68788C]"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Active filter pills */}
      <AnimatePresence initial={false}>
        {hasFilters ? (
          <motion.div
            key="active-pills"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.16 }}
            className="overflow-hidden"
          >
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5" aria-label="Active filters">
              {selectedState ? (
                <span className="inline-flex items-center gap-1 rounded border border-[#DCE8FB] bg-[#EFF5FD] px-2 py-0.5 text-[11px] font-medium text-[#315FCE]">
                  <span>State: {selectedState}</span>
                  <button
                    type="button"
                    onClick={() => onStateChange('')}
                    aria-label={`Remove state filter ${selectedState}`}
                    className="rounded p-0.5 transition-colors hover:bg-[#DCE8FB]"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ) : null}

              {selectedStatus ? (
                <span
                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium ${
                    selectedStatus === 'Active'
                      ? 'border-[#07885E]/20 bg-[#EAF7F1] text-[#07885E]'
                      : selectedStatus === 'Under Liquidation'
                        ? 'border-amber-200 bg-amber-50 text-amber-800'
                        : 'border-[#E2E8F0] bg-[#F6F8FB] text-[#172B45]'
                  }`}
                >
                  <span>Status: {selectedStatus}</span>
                  <button
                    type="button"
                    onClick={() => onStatusChange('')}
                    aria-label={`Remove status filter ${selectedStatus}`}
                    className="rounded p-0.5 transition-colors hover:bg-black/5"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
