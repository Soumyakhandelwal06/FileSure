import Fuse from 'fuse.js';
import { classifyQuery } from './classifyQuery.js';
import { MATCH_LABELS, MATCH_TIERS, compareSearchResults } from './ranking.js';

/**
 * Two-stage Fuse.js precision/recall configuration (benchmarked against companies.csv):
 * - Primary fuzzy pass (strict: score <= 0.28) runs alongside deterministic matches,
 *   keeping exact/abbreviation/former-name queries razor-sharp (zero unrelated bleed).
 * - Recovery fuzzy pass (relaxed: threshold 0.30, score <= 0.38) triggers ONLY when
 *   Pass 1 + strict fuzzy found 0 matches, rescuing multi-character typos such as
 *   "yashodp agor", "harbrly electrcals", and "westbrok textles".
 * - Separate single-key indexes for current name vs former name prevent Fuse's field-weight
 *   penalty from burying strong former-name typos (e.g. "evrline foods" -> "Everline Foods Pvt Ltd").
 */
export const DEFAULT_FUSE_OPTIONS = {
  includeScore: true,
  includeMatches: true,
  ignoreLocation: true,
  minMatchCharLength: 2,
  threshold: 0.26,
  distance: 100,
};

const STRICT_FUZZY_SCORE = 0.28;
const RELAXED_FUZZY_SCORE = 0.38;

/**
 * Build dedicated Fuse.js indexes for current and former company names.
 */
export function createSearchIndex(companies) {
  const formerCompanies = companies.filter((c) => Boolean(c.oldNameCore));

  return {
    currentCoreFuse: new Fuse(companies, {
      ...DEFAULT_FUSE_OPTIONS,
      keys: ['nameCore'],
    }),
    formerCoreFuse: new Fuse(formerCompanies, {
      ...DEFAULT_FUSE_OPTIONS,
      keys: ['oldNameCore'],
    }),
    currentRelaxedFuse: new Fuse(companies, {
      ...DEFAULT_FUSE_OPTIONS,
      threshold: 0.3,
      keys: ['nameCore'],
    }),
    formerRelaxedFuse: new Fuse(formerCompanies, {
      ...DEFAULT_FUSE_OPTIONS,
      threshold: 0.3,
      keys: ['oldNameCore'],
    }),
  };
}

/**
 * Record the highest-priority (lowest tier, then lowest score) candidate per company.
 */
function upsertCandidate(candidates, company, match) {
  const key = company.cinNormalized;
  const existing = candidates.get(key);

  if (
    !existing ||
    match.tier < existing.tier ||
    (match.tier === existing.tier && match.score < existing.score)
  ) {
    candidates.set(key, {
      company,
      tier: match.tier,
      score: match.score,
      matchType: match.matchType,
      matchLabel: MATCH_LABELS[match.matchType] || 'Match',
      matchedField: match.matchedField,
    });
  }
}

function allTokensMatchPrefix(candidateText, queryTokens) {
  if (!candidateText || queryTokens.length === 0) return false;
  const words = candidateText.split(' ');
  return queryTokens.every((token) => words.some((word) => word.startsWith(token)));
}

function allTokensMatchSubstring(candidateText, queryTokens) {
  if (!candidateText || queryTokens.length === 0) return false;
  return queryTokens.every((token) => candidateText.includes(token));
}

function runCinSearch(dataset, queryMeta) {
  const candidates = new Map();
  const q = queryMeta.cinQuery;

  // Exact O(1) lookup first — CINs are never fuzzy-matched.
  const exact = dataset.byCin.get(q);
  if (exact) {
    upsertCandidate(candidates, exact, {
      tier: MATCH_TIERS.EXACT_CIN,
      score: 0,
      matchType: 'exact_cin',
      matchedField: 'cin',
    });
    return candidates;
  }

  // Full-length 21-char CIN with no exact match: return empty rather than noisy partials.
  if (queryMeta.isFullCin) {
    return candidates;
  }

  // Partial CIN matching (prefix > sequence suffix > interior substring).
  for (const company of dataset.companies) {
    const cin = company.cinNormalized;
    if (cin.startsWith(q)) {
      upsertCandidate(candidates, company, {
        tier: MATCH_TIERS.PARTIAL_CIN,
        score: 0.05,
        matchType: 'partial_cin',
        matchedField: 'cin',
      });
    } else if (cin.endsWith(q)) {
      upsertCandidate(candidates, company, {
        tier: MATCH_TIERS.PARTIAL_CIN,
        score: 0.1,
        matchType: 'partial_cin',
        matchedField: 'cin',
      });
    } else if (cin.includes(q)) {
      upsertCandidate(candidates, company, {
        tier: MATCH_TIERS.PARTIAL_CIN,
        score: 0.2 + cin.indexOf(q) / 100,
        matchType: 'partial_cin',
        matchedField: 'cin',
      });
    }
  }

  return candidates;
}

function runBoilerplateSearch(dataset, queryMeta) {
  const candidates = new Map();
  const { normalized, tokens } = queryMeta;

  for (const company of dataset.companies) {
    if (company.nameNormalized === normalized) {
      upsertCandidate(candidates, company, {
        tier: MATCH_TIERS.EXACT_CURRENT_NAME,
        score: 0,
        matchType: 'exact_current',
        matchedField: 'name',
      });
    } else if (allTokensMatchPrefix(company.nameNormalized, tokens)) {
      upsertCandidate(candidates, company, {
        tier: MATCH_TIERS.SUBSTRING_CURRENT_NAME,
        score: 0.15,
        matchType: 'substring_current',
        matchedField: 'name',
      });
    } else if (company.oldNameNormalized && allTokensMatchPrefix(company.oldNameNormalized, tokens)) {
      upsertCandidate(candidates, company, {
        tier: MATCH_TIERS.SUBSTRING_FORMER_NAME,
        score: 0.2,
        matchType: 'substring_former',
        matchedField: 'oldName',
      });
    }
  }

  return candidates;
}

function runTextSearch(dataset, searchIndex, queryMeta) {
  const candidates = new Map();
  const { trimmed, normalized, core, tokens } = queryMeta;
  const rawLower = trimmed.toLowerCase();
  const normTokens = normalized.split(' ').filter(Boolean);
  const hasExplicitBoilerplate = normTokens.length > tokens.length;

  // Give a slight intra-tier boost when the candidate also matches explicit legal words
  // typed by the user (e.g., "Quillon India" boosts India entities; "Chandika Limited"
  // boosts public Limited companies above Private Limited within the same tier).
  const wantsPublicOnly =
    normTokens.includes('limited') && !normTokens.includes('private');
  const boilerplateBonus = (candidateNormalized) => {
    if (!hasExplicitBoilerplate || !candidateNormalized) return 0;
    if (!allTokensMatchPrefix(candidateNormalized, normTokens)) return 0;
    if (wantsPublicOnly && /\bprivate\b/.test(candidateNormalized)) return 0;
    return -0.02;
  };

  // Pass 1: deterministic exact, prefix, and substring rules on current & former names.
  for (const company of dataset.companies) {
    const currentBonus = boilerplateBonus(company.nameNormalized);
    const formerBonus = boilerplateBonus(company.oldNameNormalized);

    // Current name exact full match (literal beats punctuation/abbreviation normalized)
    if (company.nameNormalized === normalized) {
      const isLiteral = company.name.toLowerCase() === rawLower;
      upsertCandidate(candidates, company, {
        tier: MATCH_TIERS.EXACT_CURRENT_NAME,
        score: isLiteral ? 0 : 0.01,
        matchType: 'exact_current',
        matchedField: 'name',
      });
    } else if (company.nameCore === core) {
      upsertCandidate(candidates, company, {
        tier: MATCH_TIERS.CORE_CURRENT_NAME,
        score: Math.max(0, 0.02 + currentBonus),
        matchType: 'core_current',
        matchedField: 'name',
      });
    } else if (company.nameCore.startsWith(core)) {
      upsertCandidate(candidates, company, {
        tier: MATCH_TIERS.PREFIX_CURRENT_NAME,
        score: Math.max(0, 0.04 + (company.nameCore.length - core.length) / 200 + currentBonus),
        matchType: 'prefix_current',
        matchedField: 'name',
      });
    } else if (allTokensMatchPrefix(company.nameCore, tokens)) {
      upsertCandidate(candidates, company, {
        tier: MATCH_TIERS.PREFIX_CURRENT_NAME,
        score: Math.max(0, 0.1 + company.nameCore.length / 200 + currentBonus),
        matchType: 'prefix_current',
        matchedField: 'name',
      });
    } else if (
      core.length >= 2 &&
      (company.nameCore.includes(core) || allTokensMatchSubstring(company.nameCore, tokens))
    ) {
      const idx = company.nameCore.indexOf(core);
      upsertCandidate(candidates, company, {
        tier: MATCH_TIERS.SUBSTRING_CURRENT_NAME,
        score: Math.max(0, 0.2 + (idx >= 0 ? idx / 100 : 0.25) + currentBonus),
        matchType: 'substring_current',
        matchedField: 'name',
      });
    }

    // Former name (old_name) exact, prefix, and substring rules
    if (company.oldNameNormalized && company.oldNameCore) {
      if (company.oldNameNormalized === normalized || company.oldNameCore === core) {
        const isExactFull = company.oldNameNormalized === normalized;
        upsertCandidate(candidates, company, {
          tier: MATCH_TIERS.EXACT_FORMER_NAME,
          score: isExactFull ? 0 : Math.max(0, 0.02 + formerBonus),
          matchType: 'exact_former',
          matchedField: 'oldName',
        });
      } else if (company.oldNameCore.startsWith(core)) {
        upsertCandidate(candidates, company, {
          tier: MATCH_TIERS.PREFIX_FORMER_NAME,
          score: Math.max(0, 0.05 + (company.oldNameCore.length - core.length) / 200 + formerBonus),
          matchType: 'prefix_former',
          matchedField: 'oldName',
        });
      } else if (allTokensMatchPrefix(company.oldNameCore, tokens)) {
        upsertCandidate(candidates, company, {
          tier: MATCH_TIERS.PREFIX_FORMER_NAME,
          score: Math.max(0, 0.12 + company.oldNameCore.length / 200 + formerBonus),
          matchType: 'prefix_former',
          matchedField: 'oldName',
        });
      } else if (
        core.length >= 2 &&
        (company.oldNameCore.includes(core) || allTokensMatchSubstring(company.oldNameCore, tokens))
      ) {
        const idx = company.oldNameCore.indexOf(core);
        upsertCandidate(candidates, company, {
          tier: MATCH_TIERS.SUBSTRING_FORMER_NAME,
          score: Math.max(0, 0.2 + (idx >= 0 ? idx / 100 : 0.25) + formerBonus),
          matchType: 'substring_former',
          matchedField: 'oldName',
        });
      }
    }
  }

  // Pass 2: typo-tolerant fuzzy matching via Fuse.js (skip 1-char queries to avoid noise).
  if (core.length >= 2) {
    const index = searchIndex || createSearchIndex(dataset.companies);

    // Stage 2a: strict fuzzy pass (preserves high precision on normal/exact queries).
    for (const hit of index.currentCoreFuse.search(core)) {
      const score = hit.score ?? 1;
      if (score <= STRICT_FUZZY_SCORE) {
        upsertCandidate(candidates, hit.item, {
          tier: MATCH_TIERS.FUZZY_CURRENT_NAME,
          score,
          matchType: 'fuzzy_current',
          matchedField: 'name',
        });
      }
    }

    for (const hit of index.formerCoreFuse.search(core)) {
      const score = hit.score ?? 1;
      if (score <= STRICT_FUZZY_SCORE) {
        upsertCandidate(candidates, hit.item, {
          tier: MATCH_TIERS.FUZZY_FORMER_NAME,
          score,
          matchType: 'fuzzy_former',
          matchedField: 'oldName',
        });
      }
    }

    // Stage 2b: relaxed recovery pass ONLY when zero matches were found above.
    if (candidates.size === 0) {
      for (const hit of index.currentRelaxedFuse.search(core)) {
        const score = hit.score ?? 1;
        if (score <= RELAXED_FUZZY_SCORE) {
          upsertCandidate(candidates, hit.item, {
            tier: MATCH_TIERS.FUZZY_CURRENT_NAME,
            score,
            matchType: 'fuzzy_current',
            matchedField: 'name',
          });
        }
      }

      for (const hit of index.formerRelaxedFuse.search(core)) {
        const score = hit.score ?? 1;
        if (score <= RELAXED_FUZZY_SCORE) {
          upsertCandidate(candidates, hit.item, {
            tier: MATCH_TIERS.FUZZY_FORMER_NAME,
            score,
            matchType: 'fuzzy_former',
            matchedField: 'oldName',
          });
        }
      }
    }
  }

  return candidates;
}

function getFilterValue(value) {
  if (value === null || value === undefined) return 'Unknown';
  const trimmed = String(value).trim();
  return trimmed || 'Unknown';
}

function buildFacetCounts(allValues, entries, field, otherPredicate) {
  const counts = new Map();
  for (const value of allValues) {
    counts.set(value, 0);
  }

  for (const entry of entries) {
    if (!otherPredicate(entry.company)) continue;
    const key = getFilterValue(entry.company[field]);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return Array.from(counts.entries()).map(([value, count]) => ({ value, count }));
}

/**
 * Execute the complete company search pipeline (classification -> tiered matching ->
 * filter application -> deterministic ranking).
 */
export function runCompanySearch({
  dataset,
  searchIndex = null,
  query = '',
  selectedState = '',
  selectedStatus = '',
  sortBy = 'relevance',
}) {
  if (!dataset) {
    return {
      results: [],
      totalMatches: 0,
      hiddenByFiltersCount: 0,
      hiddenByStateCount: 0,
      hiddenByStatusCount: 0,
      stateFacets: [],
      statusFacets: [],
      isImplemented: true,
      queryMeta: classifyQuery(query),
    };
  }

  const queryMeta = classifyQuery(query);

  if (queryMeta.kind === 'invalid') {
    return {
      results: [],
      totalMatches: 0,
      hiddenByFiltersCount: 0,
      hiddenByStateCount: 0,
      hiddenByStatusCount: 0,
      stateFacets: (dataset.states || []).map((value) => ({ value, count: 0 })),
      statusFacets: (dataset.statuses || []).map((value) => ({ value, count: 0 })),
      isImplemented: true,
      queryMeta,
    };
  }

  let matchedEntries;

  if (queryMeta.kind === 'empty') {
    matchedEntries = dataset.companies.map((company) => ({
      company,
      tier: 99,
      score: 0,
      matchType: null,
      matchLabel: null,
      matchedField: null,
    }));
  } else {
    let candidateMap;
    if (queryMeta.kind === 'cin') {
      candidateMap = runCinSearch(dataset, queryMeta);
    } else if (queryMeta.kind === 'boilerplate_only') {
      candidateMap = runBoilerplateSearch(dataset, queryMeta);
    } else {
      candidateMap = runTextSearch(dataset, searchIndex, queryMeta);
    }
    matchedEntries = Array.from(candidateMap.values());
  }

  // Safely match missing/empty state or status values against "Unknown".
  const matchesState = (company) =>
    !selectedState || getFilterValue(company.state) === selectedState;
  const matchesStatus = (company) =>
    !selectedStatus || getFilterValue(company.status) === selectedStatus;

  // Apply state and status filters AFTER scoring so we can compute exact hidden counts
  // and dynamic per-option facet counts without mutating dataset.companies.
  const filteredEntries = matchedEntries.filter(
    (entry) => matchesState(entry.company) && matchesStatus(entry.company)
  );

  const stateFacets = buildFacetCounts(
    dataset.states || [],
    matchedEntries,
    'state',
    matchesStatus
  );

  const statusFacets = buildFacetCounts(
    dataset.statuses || [],
    matchedEntries,
    'status',
    matchesState
  );

  const hiddenByStateCount = selectedState
    ? matchedEntries.filter(
        (entry) => matchesStatus(entry.company) && !matchesState(entry.company)
      ).length
    : 0;

  const hiddenByStatusCount = selectedStatus
    ? matchedEntries.filter(
        (entry) => matchesState(entry.company) && !matchesStatus(entry.company)
      ).length
    : 0;

  const effectiveSort = queryMeta.kind === 'empty' && sortBy === 'relevance' ? 'name' : sortBy;
  filteredEntries.sort((a, b) => compareSearchResults(a, b, effectiveSort));

  return {
    results: filteredEntries,
    totalMatches: matchedEntries.length,
    hiddenByFiltersCount: matchedEntries.length - filteredEntries.length,
    hiddenByStateCount,
    hiddenByStatusCount,
    stateFacets,
    statusFacets,
    isImplemented: true,
    queryMeta,
  };
}
