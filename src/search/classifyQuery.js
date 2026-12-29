import { CIN_PATTERN } from '../utils/constants.js';
import {
  collapseWhitespace,
  extractCoreName,
  normalizeCin,
  normalizeCompanyName,
} from '../utils/normalize.js';

const GENERAL_CIN_PATTERN = /^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
const MAX_QUERY_LENGTH = 120;

/**
 * Strip optional leading "CIN:" label and punctuation so pasted identifiers
 * like "CIN: U63241-UP-2023-PTC-100000!" still resolve cleanly.
 */
function extractCinCandidate(trimmed) {
  const withoutLabel = trimmed.replace(/^cin[\s:#\-_/]*/i, '');
  return normalizeCin(withoutLabel.replace(/[^\p{L}\p{N}]+/gu, ''));
}

/**
 * Classify a raw user query into one of:
 * - 'empty'            -> no input (browse all / filtered records)
 * - 'invalid'          -> symbols/punctuation only, single digit, or too long
 * - 'cin'              -> full or partial CIN / company registration number
 * - 'boilerplate_only' -> contains only legal words (india, private, limited, pvt, ltd)
 * - 'text'             -> company name (current or former) / free-text search
 */
export function classifyQuery(rawQuery = '') {
  const trimmed = collapseWhitespace(rawQuery);

  if (!trimmed) {
    return {
      kind: 'empty',
      raw: '',
      trimmed: '',
      cinQuery: '',
      isFullCin: false,
      normalized: '',
      core: '',
      tokens: [],
    };
  }

  if (trimmed.length > MAX_QUERY_LENGTH) {
    return {
      kind: 'invalid',
      reason: 'too_long',
      message: `Search query is too long (${trimmed.length} characters). Please enter ${MAX_QUERY_LENGTH} characters or fewer.`,
      raw: rawQuery,
      trimmed,
      cinQuery: '',
      isFullCin: false,
      normalized: '',
      core: '',
      tokens: [],
    };
  }

  const cinQuery = normalizeCin(trimmed);
  const cinCandidate = extractCinCandidate(trimmed);
  const normalized = normalizeCompanyName(trimmed);
  const core = extractCoreName(trimmed);

  // Reject queries with no alphanumeric characters (e.g., "???", "---", emojis).
  if (!/[\p{L}\p{N}]/u.test(trimmed) || !normalized) {
    return {
      kind: 'invalid',
      reason: 'no_searchable_chars',
      message: 'Enter letters or digits to search by company name, former name, or CIN.',
      raw: rawQuery,
      trimmed,
      cinQuery: '',
      isFullCin: false,
      normalized: '',
      core: '',
      tokens: [],
    };
  }

  // Exact full CIN check (handles "CIN: ...", lowercase, spaces, hyphens, trailing punctuation).
  if (CIN_PATTERN.test(cinCandidate) || GENERAL_CIN_PATTERN.test(cinCandidate)) {
    return {
      kind: 'cin',
      raw: rawQuery,
      trimmed,
      cinQuery: cinCandidate,
      isFullCin: true,
      normalized,
      core,
      tokens: [cinCandidate],
    };
  }

  // Single digit alone is too ambiguous for partial CIN lookup.
  if (/^\d$/.test(cinQuery)) {
    return {
      kind: 'invalid',
      reason: 'too_short_cin',
      message: 'Enter at least 2 digits to search by partial CIN (for example, "100137").',
      raw: rawQuery,
      trimmed,
      cinQuery,
      isFullCin: false,
      normalized,
      core,
      tokens: [cinQuery],
    };
  }

  // Partial CIN detection: single token containing digits (or exact PTC/PLC code).
  const isSingleToken = !/\s/.test(trimmed);
  const isAlphanumericOnly = /^[A-Z0-9]+$/.test(cinQuery);
  const hasDigit = /\d/.test(cinQuery);
  const isEntityTypeCode = cinQuery === 'PTC' || cinQuery === 'PLC';

  if (
    isSingleToken &&
    isAlphanumericOnly &&
    ((hasDigit && cinQuery.length >= 2) || isEntityTypeCode)
  ) {
    return {
      kind: 'cin',
      raw: rawQuery,
      trimmed,
      cinQuery,
      isFullCin: false,
      normalized,
      core,
      tokens: [cinQuery],
    };
  }

  // Query consists strictly of legal boilerplate (e.g., "india", "private limited", "pvt ltd").
  if (!core) {
    return {
      kind: 'boilerplate_only',
      raw: rawQuery,
      trimmed,
      cinQuery,
      isFullCin: false,
      normalized,
      core: '',
      tokens: normalized.split(' ').filter(Boolean),
    };
  }

  return {
    kind: 'text',
    raw: rawQuery,
    trimmed,
    cinQuery,
    isFullCin: false,
    normalized,
    core,
    tokens: core.split(' ').filter(Boolean),
  };
}
