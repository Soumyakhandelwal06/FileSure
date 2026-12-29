import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';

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
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 sm:max-w-lg">
          <div>
            <label
              htmlFor="state-filter"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              State / UT
            </label>
            <div className="relative">
              <select
                id="state-filter"
                value={selectedState}
                onChange={(e) => onStateChange(e.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-300 bg-white py-2.5 pr-9 pl-3 text-sm text-slate-800 shadow-2xs transition hover:border-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              >
                <option value="">
                  All states{totalStatesCount !== null ? ` (${totalStatesCount})` : ''}
                </option>
                {stateOptions.map(({ value, count }) => (
                  <option key={value} value={value}>
                    {value}
                    {count !== null ? ` (${count})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="status-filter"
              className="mb-1.5 block text-xs font-medium text-slate-600"
            >
              Company status
            </label>
            <div className="relative">
              <select
                id="status-filter"
                value={selectedStatus}
                onChange={(e) => onStatusChange(e.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-300 bg-white py-2.5 pr-9 pl-3 text-sm text-slate-800 shadow-2xs transition hover:border-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              >
                <option value="">
                  All statuses{totalStatusesCount !== null ? ` (${totalStatusesCount})` : ''}
                </option>
                {statusOptions.map(({ value, count }) => (
                  <option key={value} value={value}>
                    {value}
                    {count !== null ? ` (${count})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {hasFilters ? (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-[42px] items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-navy-900 focus:outline-none focus:ring-2 focus:ring-brand-100"
          >
            Clear all filters
          </button>
        ) : null}
      </div>

      {hasFilters ? (
        <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
          {selectedState ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-brand-700">
              <span>State: {selectedState}</span>
              <button
                type="button"
                onClick={() => onStateChange('')}
                aria-label={`Remove state filter ${selectedState}`}
                className="rounded-full p-0.5 transition hover:bg-blue-100"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ) : null}

          {selectedStatus ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-brand-700">
              <span>Status: {selectedStatus}</span>
              <button
                type="button"
                onClick={() => onStatusChange('')}
                aria-label={`Remove status filter ${selectedStatus}`}
                className="rounded-full p-0.5 transition hover:bg-blue-100"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
