import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Header from './components/Header.jsx';
import SearchBar from './components/SearchBar.jsx';
import ExampleQueries from './components/ExampleQueries.jsx';
import FilterBar from './components/FilterBar.jsx';
import CompanyCard from './components/CompanyCard.jsx';
import CompanyDetailDrawer from './components/CompanyDetailDrawer.jsx';
import InitialState from './components/InitialState.jsx';
import EmptyState from './components/EmptyState.jsx';
import ErrorState from './components/ErrorState.jsx';
import LoadingState from './components/LoadingState.jsx';
import SearchGuideModal from './components/SearchGuideModal.jsx';
import { useCompanies } from './hooks/useCompanies.js';
import { useCompanySearch } from './hooks/useCompanySearch.js';

const PAGE_SIZE = 20;

export default function App() {
  const { dataset, loading, error, warnings, retry } = useCompanies();
  const {
    query,
    setQuery,
    selectedState,
    setSelectedState,
    selectedStatus,
    setSelectedStatus,
    sortBy,
    setSortBy,
    clearFilters,
    resetAll,
    results,
    totalMatches,
    hiddenByFiltersCount,
    hiddenByStateCount,
    hiddenByStatusCount,
    stateFacets,
    statusFacets,
    queryMeta,
  } = useCompanySearch(dataset);

  const searchInputRef = useRef(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isBrowsingAll, setIsBrowsingAll] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Reset pagination whenever search or filters change.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, selectedState, selectedStatus, sortBy]);

  // Press "/" outside form inputs to jump straight to the search bar.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (isGuideOpen || selectedCompany) return;
      event.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isGuideOpen, selectedCompany]);

  const handleSelectExample = (exampleQuery) => {
    setQuery(exampleQuery);
    setIsBrowsingAll(false);
    searchInputRef.current?.focus();
  };

  const handleResetHome = () => {
    resetAll();
    setIsBrowsingAll(false);
    setSelectedCompany(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Header totalCompanies={0} onOpenGuide={() => setIsGuideOpen(true)} onResetHome={handleResetHome} />
        <LoadingState />
      </div>
    );
  }

  if (error || !dataset) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Header totalCompanies={0} onOpenGuide={() => setIsGuideOpen(true)} onResetHome={handleResetHome} />
        <main className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
          <ErrorState
            title="Could not load company dataset"
            message={error || 'The CSV dataset could not be initialized.'}
            actionLabel="Retry loading CSV"
            onAction={retry}
          />
        </main>
      </div>
    );
  }

  const { stats } = dataset;
  const hasActiveCriteria =
    queryMeta.kind !== 'empty' || Boolean(selectedState) || Boolean(selectedStatus);
  const showInitialState = !hasActiveCriteria && !isBrowsingAll;
  const visibleResults = results.slice(0, visibleCount);
  const hasMore = results.length > visibleCount;

  const emptyConfig = (() => {
    if (queryMeta.kind === 'invalid') {
      return {
        title:
          queryMeta.reason === 'too_long'
            ? 'Search query is too long'
            : queryMeta.reason === 'too_short_cin'
              ? 'Enter more digits to search CINs'
              : 'No searchable characters found',
        description: queryMeta.message,
        hints: [
          'Try a shorter company name (brand or sector keyword).',
          'Paste a 21-character CIN or at least 2 digits from the sequence number.',
          'Avoid using punctuation or emojis alone.',
        ],
        actionLabel: 'Clear search',
        onAction: () => setQuery(''),
        showSuggestions: true,
      };
    }

    if (queryMeta.kind === 'cin' && queryMeta.isFullCin && totalMatches === 0) {
      return {
        title: 'No company found for this CIN',
        description:
          'Exact CIN lookup did not match any record. Mistyped full CINs are not fuzzy-matched so you never get the wrong entity.',
        hints: [
          'Double-check every character of the 21-character CIN.',
          'Search using the last 6 sequence digits (e.g., "100137").',
          'Search by current or previous company name instead.',
        ],
        actionLabel: 'Clear search',
        onAction: () => setQuery(''),
        showSuggestions: true,
      };
    }

    if (hiddenByFiltersCount > 0) {
      if (hiddenByStateCount > 0 && hiddenByStatusCount === 0) {
        return {
          title: `No matches in ${selectedState}`,
          description: `${hiddenByStateCount.toLocaleString('en-IN')} matching record(s) exist in other states.`,
          hints: [
            `Remove the "${selectedState}" state filter to view all matches.`,
            'Double-check whether the company is registered in a different state.',
          ],
          actionLabel: 'Show all states',
          onAction: () => setSelectedState(''),
          showSuggestions: false,
        };
      }
      if (hiddenByStatusCount > 0 && hiddenByStateCount === 0) {
        return {
          title: `No ${selectedStatus} matches`,
          description: `${hiddenByStatusCount.toLocaleString('en-IN')} matching record(s) exist under other statuses.`,
          hints: [
            `Remove the "${selectedStatus}" status filter to view all matches.`,
            'Renamed or historical entities may be Amalgamated, Strike Off, or Under Liquidation.',
          ],
          actionLabel: 'Show all statuses',
          onAction: () => setSelectedStatus(''),
          showSuggestions: false,
        };
      }
      return {
        title: 'No matches with current filters',
        description: `${hiddenByFiltersCount.toLocaleString('en-IN')} matching record(s) are hidden by your active filters.`,
        hints: [
          'Remove one or more filters to broaden the result set.',
          'Your search query will remain intact when you clear filters.',
        ],
        actionLabel: 'Clear all filters',
        onAction: clearFilters,
        showSuggestions: false,
      };
    }

    return {
      title: 'No matching companies found',
      description:
        `We searched current names, previous registered names, and CINs across all ${stats.totalCompanies.toLocaleString('en-IN')} records with no matches.`,
      hints: [
        'Check the spelling of the company name.',
        'Try a shorter company name (for example, just the brand word).',
        'Try a previous company name if the entity was renamed.',
        'Search using the CIN or a partial sequence number.',
        ...(selectedState || selectedStatus
          ? ['Remove one or more filters to expand your search.']
          : []),
      ],
      actionLabel: 'Reset search & filters',
      onAction: () => {
        resetAll();
        setIsBrowsingAll(false);
      },
      showSuggestions: true,
    };
  })();

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Header
        totalCompanies={stats.totalCompanies}
        onOpenGuide={() => setIsGuideOpen(true)}
        onResetHome={handleResetHome}
      />

      {/* Focal search hero band */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-wider text-brand-700 uppercase">
              Corporate Registry Search
            </p>
            <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              Find Indian company records accurately
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Built for due diligence and compliance checks. Search by current name,
              previous registered name, or CIN across{' '}
              <span className="font-medium text-slate-800 tabular-nums">
                {stats.totalCompanies.toLocaleString('en-IN')}
              </span>{' '}
              company records.
            </p>
          </div>

          <div className="mx-auto mt-7 max-w-3xl space-y-4">
            <SearchBar
              ref={searchInputRef}
              value={query}
              onChange={(nextValue) => {
                setQuery(nextValue);
                if (nextValue.trim()) setIsBrowsingAll(false);
              }}
            />
            {queryMeta.kind === 'invalid' ? (
              <p role="alert" className="text-center text-xs font-medium text-amber-800">
                {queryMeta.message}
              </p>
            ) : null}
            <ExampleQueries onSelect={handleSelectExample} />
          </div>
        </div>
      </section>

      {/* Main workspace: filters + states/results */}
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <section
          aria-label="Filter companies"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:px-5 sm:py-4"
        >
          <FilterBar
            states={dataset.states}
            statuses={dataset.statuses}
            stateFacets={stateFacets}
            statusFacets={statusFacets}
            selectedState={selectedState}
            selectedStatus={selectedStatus}
            onStateChange={setSelectedState}
            onStatusChange={setSelectedStatus}
            onClearFilters={clearFilters}
          />
        </section>

        {warnings.length > 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            {warnings.length} data warning(s) noted while importing CSV records.
          </div>
        ) : null}

        {showInitialState ? (
          <InitialState
            stats={stats}
            onBrowseAll={() => setIsBrowsingAll(true)}
          />
        ) : (
          <section aria-label="Search results" className="space-y-4">
            {/* Results summary & sort toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className="text-sm text-slate-600 tabular-nums"
              >
                <span className="font-semibold text-navy-900">
                  {results.length.toLocaleString('en-IN')}
                </span>{' '}
                {results.length === 1 ? 'company' : 'companies'} matched
                {hiddenByFiltersCount > 0 ? (
                  <span className="ml-1.5 text-xs text-slate-500">
                    ({hiddenByFiltersCount.toLocaleString('en-IN')} hidden by filters)
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="sort-select"
                  className="text-xs font-medium text-slate-500"
                >
                  Sort by
                </label>
                <div className="relative">
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="appearance-none rounded-lg border border-slate-300 bg-white py-1.5 pr-8 pl-3 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                  >
                    <option value="relevance">Relevance</option>
                    <option value="name">Name (A–Z)</option>
                    <option value="newest">Newest incorporated</option>
                    <option value="oldest">Oldest incorporated</option>
                    <option value="capital_desc">Highest capital</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            {visibleResults.length === 0 ? (
              <EmptyState
                title={emptyConfig.title}
                description={emptyConfig.description}
                hints={emptyConfig.hints}
                actionLabel={emptyConfig.actionLabel}
                onAction={emptyConfig.onAction}
                showSuggestions={emptyConfig.showSuggestions}
                onSelectSuggestion={handleSelectExample}
              />
            ) : (
              <>
                <div className="space-y-3">
                  {visibleResults.map(({ company, matchLabel, matchedField }) => (
                    <CompanyCard
                      key={company.cin}
                      company={company}
                      matchLabel={matchLabel}
                      matchedField={matchedField}
                      onSelect={setSelectedCompany}
                    />
                  ))}
                </div>

                {hasMore ? (
                  <div className="flex flex-col items-center gap-2 pt-3">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-navy-900 shadow-2xs transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-100"
                    >
                      Load more ({results.length - visibleCount} remaining)
                    </button>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Showing {visibleResults.length} of {results.length.toLocaleString('en-IN')}
                    </p>
                  </div>
                ) : null}
              </>
            )}
          </section>
        )}
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>
            <span className="font-semibold text-navy-900">FileSure</span> · Company search interface over fictional Indian corporate dataset
          </p>
          <p className="tabular-nums">
            {stats.totalCompanies.toLocaleString('en-IN')} records · {stats.stateCount} states &amp; UTs
          </p>
        </div>
      </footer>

      <CompanyDetailDrawer
        company={selectedCompany}
        onClose={() => setSelectedCompany(null)}
      />

      <SearchGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        stats={stats}
      />
    </div>
  );
}
