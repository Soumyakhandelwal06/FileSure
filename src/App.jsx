import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Header from './components/Header.jsx';
import SearchBar from './components/SearchBar.jsx';
import ExampleQueries from './components/ExampleQueries.jsx';
import StatsStrip from './components/StatsStrip.jsx';
import FilterBar from './components/FilterBar.jsx';
import CompanyCard from './components/CompanyCard.jsx';
import CompanyTable from './components/CompanyTable.jsx';
import CompanyDetailDrawer from './components/CompanyDetailDrawer.jsx';
import CorporateNetworkFallback from './components/CorporateNetworkFallback.jsx';
import InitialState from './components/InitialState.jsx';
import EmptyState from './components/EmptyState.jsx';
import ErrorState from './components/ErrorState.jsx';
import LoadingState from './components/LoadingState.jsx';
import SearchGuideModal from './components/SearchGuideModal.jsx';
import { useCompanies } from './hooks/useCompanies.js';
import { useCompanySearch } from './hooks/useCompanySearch.js';

// Lazy-load Three.js into a separate async chunk so initial JS stays fast.
const CorporateNetwork3D = lazy(() => import('./components/CorporateNetwork3D.jsx'));

const PAGE_SIZE = 20;
const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (event) => setIsDesktop(event.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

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
  const workspaceRef = useRef(null);
  const isDesktop = useIsDesktop();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Restrained scroll parallax on the compact hero 3D visual (window-based so ref hydration never warns).
  const { scrollY } = useScroll();
  const networkParallaxY = useTransform(scrollY, [0, 360], [0, 22]);

  // Reset pagination whenever search, filters, or sort order changes.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, selectedState, selectedStatus, sortBy]);

  // Press "/" outside form fields to jump directly to search.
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
    searchInputRef.current?.focus();
  };

  const handleSearchSubmit = (submittedQuery) => {
    if (!submittedQuery.trim()) {
      searchInputRef.current?.focus();
      return;
    }
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleResetHome = () => {
    resetAll();
    setSelectedCompany(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F8FB]">
        <Header
          totalCompanies={0}
          onOpenGuide={() => setIsGuideOpen(true)}
          onResetHome={handleResetHome}
        />
        <LoadingState />
      </div>
    );
  }

  if (error || !dataset) {
    return (
      <div className="min-h-screen bg-[#F6F8FB]">
        <Header
          totalCompanies={0}
          onOpenGuide={() => setIsGuideOpen(true)}
          onResetHome={handleResetHome}
        />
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
  const visibleResults = results.slice(0, visibleCount);
  const hasMore = results.length > visibleCount;
  const isSearching = queryMeta.kind !== 'empty';
  const activeQueryLabel =
    isSearching && queryMeta.trimmed
      ? queryMeta.trimmed.length > 36
        ? `${queryMeta.trimmed.slice(0, 36)}…`
        : queryMeta.trimmed
      : '';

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
          'Search using the last 6 sequence digits or state + year code.',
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
            'Verify whether the company is registered in a different state.',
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
            'Historical entities may be Amalgamated, Strike Off, or Under Liquidation.',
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
          'Your search query stays intact when you clear filters.',
        ],
        actionLabel: 'Clear all filters',
        onAction: clearFilters,
        showSuggestions: false,
      };
    }

    return {
      title: 'No matching companies found',
      description: `We searched current names, previous registered names, and CINs across all ${stats.totalCompanies.toLocaleString('en-IN')} records with no matches.`,
      hints: [
        'Check the spelling of the company name.',
        'Try a shorter company name (just the brand keyword).',
        'Try a previous company name if the entity was renamed.',
        'Search using the CIN or a partial sequence number.',
        ...(selectedState || selectedStatus
          ? ['Remove one or more filters to expand your search.']
          : []),
      ],
      actionLabel: 'Reset search & filters',
      onAction: resetAll,
      showSuggestions: true,
    };
  })();

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB]">
      <Header
        totalCompanies={stats.totalCompanies}
        onOpenGuide={() => setIsGuideOpen(true)}
        onResetHome={handleResetHome}
      />

      {/* Elevated hero band: editorial left column + compact 3D WebGL network on desktop */}
      <section className="hero-surface relative overflow-hidden border-b border-[#E2E8F0]">
        {/* Architectural grid backdrop */}
        <div
          aria-hidden="true"
          className="hero-grid pointer-events-none absolute inset-0"
        />

        {/* Soft layered blue & emerald gradient blur orbs */}
        <div
          aria-hidden="true"
          className="hero-blur-orb pointer-events-none absolute -top-24 left-[8%] h-72 w-72 rounded-full bg-[#5B8DEF]/25 blur-3xl sm:h-88 sm:w-88"
        />
        <div
          aria-hidden="true"
          className="hero-blur-orb pointer-events-none absolute -bottom-28 right-[6%] h-72 w-80 rounded-full bg-[#07885E]/20 blur-3xl sm:h-88 sm:w-96"
          style={{ animationDelay: '-9s' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-[48%] h-64 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-[#315FCE]/16 via-[#5B8DEF]/14 to-[#07885E]/16 blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8 lg:py-9 xl:px-10">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
            {/* Left primary focus: intro + search console + example queries */}
            <div className="space-y-5 lg:col-span-7">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
              >
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="gradient-accent-line h-[2px] w-6 rounded-full" aria-hidden="true" />
                  <span className="text-[11px] font-semibold tracking-[0.06em] text-[#315FCE] uppercase">
                    Indian Corporate Registry
                  </span>
                </div>

                <h1 className="font-heading text-[28px] font-bold leading-[1.14] tracking-[-0.028em] text-[#10243A] sm:text-[38px] lg:text-[42px]">
                  Company intelligence, made accessible.
                </h1>

                <p className="mt-2.5 max-w-[560px] text-[15px] leading-relaxed text-[#68788C] sm:text-[16px]">
                  Find and identify Indian companies using their registered name, previous name or CIN.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.08, ease: EASE_OUT_EXPO }}
                className="space-y-3"
              >
                <SearchBar
                  ref={searchInputRef}
                  value={query}
                  onSubmit={handleSearchSubmit}
                  onChange={setQuery}
                />

                {queryMeta.kind === 'invalid' ? (
                  <p role="alert" className="text-xs font-medium text-amber-800">
                    {queryMeta.message}
                  </p>
                ) : null}

                <ExampleQueries dataset={dataset} onSelect={handleSelectExample} />
              </motion.div>
            </div>

            {/* Right borderless WebGL corporate-network constellation (seamless on hero canvas) */}
            {isDesktop ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.12, ease: EASE_OUT_EXPO }}
                style={{ y: networkParallaxY }}
                className="lg:col-span-5"
              >
                <Suspense
                  fallback={<CorporateNetworkFallback className="h-[290px] w-full xl:h-[320px]" />}
                >
                  <CorporateNetwork3D
                    isSearching={isSearching}
                    className="h-[290px] w-full xl:h-[320px]"
                  />
                </Suspense>
              </motion.div>
            ) : (
              <div className="hidden h-[190px] w-full sm:block lg:hidden">
                <CorporateNetworkFallback className="h-full w-full" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main centered workspace */}
      <main
        ref={workspaceRef}
        className="mx-auto w-full max-w-[1360px] flex-1 space-y-5 px-4 py-6 sm:px-6 lg:px-8 xl:px-10"
      >
        {/* Compact light-surface registry KPI strip with count-up */}
        <StatsStrip stats={stats} />

        {warnings.length > 0 ? (
          <div className="rounded-lg border border-[#DCE8FB] bg-[#EFF5FD] px-4 py-2.5 text-xs text-[#172B45]">
            {warnings.length} data notice(s) noted while importing CSV records.
          </div>
        ) : null}

        {/* Unified Registry Workspace: Filter Toolbar + Live Table / Cards */}
        <section
          aria-label="Company registry results"
          className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(11,25,43,0.05)]"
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
            sortBy={sortBy}
            onSortChange={setSortBy}
            resultCount={results.length}
            hiddenByFiltersCount={hiddenByFiltersCount}
            queryLabel={activeQueryLabel}
          />

          <motion.div
            key={`${queryMeta.kind}-${selectedState}-${selectedStatus}-${sortBy}`}
            initial={{ opacity: 0.72 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            {visibleResults.length === 0 ? (
              <EmptyState
                dataset={dataset}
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
                {/* Desktop & tablet adaptive registry table */}
                <div className="hidden md:block">
                  <CompanyTable
                    items={visibleResults}
                    query={isSearching ? queryMeta.trimmed : ''}
                    onSelect={setSelectedCompany}
                  />
                </div>

                {/* Mobile registry cards */}
                <div className="grid grid-cols-1 gap-3 bg-[#F6F8FB]/70 p-3 sm:p-4 md:hidden">
                  {visibleResults.map(({ company, matchLabel, matchedField }) => (
                    <CompanyCard
                      key={company.cin}
                      company={company}
                      matchLabel={matchLabel}
                      matchedField={matchedField}
                      query={isSearching ? queryMeta.trimmed : ''}
                      onSelect={setSelectedCompany}
                    />
                  ))}
                </div>

                {/* Footer pagination bar inside workspace */}
                <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F6F8FB]/60 px-4 py-3 sm:flex-row sm:px-6">
                  <p className="text-xs text-[#68788C] tabular-nums">
                    Showing{' '}
                    <span className="font-semibold text-[#172B45]">
                      1–{visibleResults.length}
                    </span>{' '}
                    of{' '}
                    <span className="font-semibold text-[#172B45]">
                      {results.length.toLocaleString('en-IN')}
                    </span>{' '}
                    {results.length === 1 ? 'record' : 'records'}
                  </p>

                  {hasMore ? (
                    <motion.button
                      type="button"
                      whileHover={{ y: -0.5 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ duration: 0.12 }}
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      className="rounded-md border border-[#E2E8F0] bg-white px-4 py-1.5 text-xs font-semibold text-[#172B45] transition-colors hover:border-[#5B8DEF] hover:bg-[#EFF5FD] hover:text-[#315FCE] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/20"
                    >
                      Load {Math.min(PAGE_SIZE, results.length - visibleCount)} more
                    </motion.button>
                  ) : null}
                </div>
              </>
            )}
          </motion.div>
        </section>

        {/* Compact secondary capabilities strip with scroll reveal */}
        <InitialState />
      </main>

      <footer className="mt-6 border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-[#68788C] sm:flex-row sm:px-6 lg:px-8 xl:px-10">
          <p>
            <span className="font-semibold text-[#10243A]">FileSure</span> · Indian corporate registry search over fictional dataset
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
