import { useDeferredValue, useMemo, useState } from 'react';
import { createSearchIndex, runCompanySearch } from '../search/searchEngine.js';

/**
 * Manage search query, filters, and sort state while keeping all search logic
 * inside src/search/searchEngine.js.
 */
export function useCompanySearch(dataset) {
  const [query, setQuery] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [sortBy, setSortBy] = useState('relevance');

  const deferredQuery = useDeferredValue(query);

  const searchIndex = useMemo(() => {
    if (!dataset?.companies) return null;
    return createSearchIndex(dataset.companies);
  }, [dataset]);

  const searchOutput = useMemo(
    () =>
      runCompanySearch({
        dataset,
        searchIndex,
        query: deferredQuery,
        selectedState,
        selectedStatus,
        sortBy,
      }),
    [dataset, searchIndex, deferredQuery, selectedState, selectedStatus, sortBy]
  );

  // Clears only state & status filters without touching the search query.
  const clearFilters = () => {
    setSelectedState('');
    setSelectedStatus('');
  };

  // Clears both search query and active filters.
  const resetAll = () => {
    setQuery('');
    setSelectedState('');
    setSelectedStatus('');
  };

  const activeFilterCount = (selectedState ? 1 : 0) + (selectedStatus ? 1 : 0);

  return {
    query,
    setQuery,
    selectedState,
    setSelectedState,
    selectedStatus,
    setSelectedStatus,
    sortBy,
    setSortBy,
    activeFilterCount,
    clearFilters,
    resetAll,
    ...searchOutput,
  };
}
