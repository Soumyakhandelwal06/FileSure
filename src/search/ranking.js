import { COMPANY_STATUS_ORDER } from '../utils/constants.js';

/**
 * Deterministic relevance tiers (lower number = higher priority).
 * Guarantees exact CIN and exact current-name hits always outrank partial,
 * former-name, and fuzzy matches.
 */
export const MATCH_TIERS = {
  EXACT_CIN: 1,
  PARTIAL_CIN: 2,
  EXACT_CURRENT_NAME: 3,
  CORE_CURRENT_NAME: 4,
  EXACT_FORMER_NAME: 5,
  PREFIX_CURRENT_NAME: 6,
  PREFIX_FORMER_NAME: 7,
  SUBSTRING_CURRENT_NAME: 8,
  SUBSTRING_FORMER_NAME: 9,
  FUZZY_CURRENT_NAME: 10,
  FUZZY_FORMER_NAME: 11,
};

export const MATCH_LABELS = {
  exact_cin: 'CIN Match',
  partial_cin: 'CIN Partial',
  exact_current: 'Current Name',
  core_current: 'Current Name',
  exact_former: 'Former Name',
  prefix_current: 'Current Name',
  prefix_former: 'Former Name',
  substring_current: 'Partial Match',
  substring_former: 'Former Name (Partial)',
  fuzzy_current: 'Close Match',
  fuzzy_former: 'Former Name (Close)',
};

const STATUS_RANK = new Map(
  COMPANY_STATUS_ORDER.map((status, index) => [status, index])
);

function getStatusRank(status) {
  return STATUS_RANK.has(status) ? STATUS_RANK.get(status) : COMPANY_STATUS_ORDER.length;
}

/**
 * Compare two search result entries deterministically.
 */
export function compareSearchResults(a, b, sortBy = 'relevance') {
  if (sortBy === 'name') {
    return (
      a.company.name.localeCompare(b.company.name) ||
      a.company.cinNormalized.localeCompare(b.company.cinNormalized)
    );
  }

  if (sortBy === 'name_desc') {
    return (
      b.company.name.localeCompare(a.company.name) ||
      a.company.cinNormalized.localeCompare(b.company.cinNormalized)
    );
  }

  if (sortBy === 'newest') {
    const yearDiff = (b.company.incorporated || '').localeCompare(a.company.incorporated || '');
    return (
      yearDiff ||
      a.company.name.localeCompare(b.company.name) ||
      a.company.cinNormalized.localeCompare(b.company.cinNormalized)
    );
  }

  if (sortBy === 'oldest') {
    const yearDiff = (a.company.incorporated || '').localeCompare(b.company.incorporated || '');
    return (
      yearDiff ||
      a.company.name.localeCompare(b.company.name) ||
      a.company.cinNormalized.localeCompare(b.company.cinNormalized)
    );
  }

  if (sortBy === 'capital_desc') {
    const capDiff = (b.company.paidUpCapitalInr ?? -1) - (a.company.paidUpCapitalInr ?? -1);
    return (
      capDiff ||
      a.company.name.localeCompare(b.company.name) ||
      a.company.cinNormalized.localeCompare(b.company.cinNormalized)
    );
  }

  // Default: relevance tier -> score (lower is better) -> status priority -> name -> CIN
  if (a.tier !== b.tier) return a.tier - b.tier;
  if (Math.abs(a.score - b.score) > 1e-6) return a.score - b.score;

  const statusDiff = getStatusRank(a.company.status) - getStatusRank(b.company.status);
  if (statusDiff !== 0) return statusDiff;

  return (
    a.company.name.localeCompare(b.company.name) ||
    a.company.cinNormalized.localeCompare(b.company.cinNormalized)
  );
}
