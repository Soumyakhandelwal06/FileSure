import { BOILERPLATE_WORDS } from './constants.js';

/**
 * Clean outer and repeated internal whitespace while preserving original
 * capitalization, punctuation, parentheses, and legal abbreviations.
 */
export function collapseWhitespace(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\s+/g, ' ').trim();
}

/**
 * Normalize a CIN strictly for lookup/search keys (uppercase, no spaces or hyphens).
 * Never use this to overwrite the original identifier stored for display.
 */
export function normalizeCin(value = '') {
  return String(value).replace(/[\s\-_/]+/g, '').trim().toUpperCase();
}

/**
 * Normalize a company name or free-text query while preserving distinguishing tokens:
 * - lowercase
 * - replace punctuation/symbols with spaces (e.g., parentheses, dots, commas, hyphens)
 * - expand common Indian legal abbreviations (pvt -> private, ltd -> limited)
 * - collapse extra whitespace
 */
export function normalizeCompanyName(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\bpvt\b/g, 'private')
    .replace(/\bltd\b/g, 'limited')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strip legal boilerplate words (india, private, limited) so fuzzy matching
 * focuses on distinctive brand and sector tokens.
 */
export function extractCoreName(value = '') {
  const normalized = normalizeCompanyName(value);
  if (!normalized) return '';

  return normalized
    .split(' ')
    .filter((token) => token && !BOILERPLATE_WORDS.has(token))
    .join(' ');
}
