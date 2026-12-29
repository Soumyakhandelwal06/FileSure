import Papa from 'papaparse';
import {
  CIN_PATTERN,
  COMPANY_STATUS_ORDER,
  REQUIRED_CSV_COLUMNS,
} from '../utils/constants.js';
import {
  collapseWhitespace,
  extractCoreName,
  normalizeCin,
  normalizeCompanyName,
} from '../utils/normalize.js';

const BASE_URL = import.meta.env?.BASE_URL ?? '/';
export const DEFAULT_CSV_URL = `${BASE_URL}data/companies.csv`;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value) {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parseCapital(rawValue) {
  const cleaned = collapseWhitespace(rawValue).replace(/,/g, '');
  if (!cleaned) return { value: null, invalid: false };
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return { value: null, invalid: true };
  }
  const numeric = Number(cleaned);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return { value: null, invalid: true };
  }
  return { value: numeric, invalid: false };
}

/**
 * Map a single raw CSV record (keyed by dynamic CSV headers) into the app's
 * internal company structure while preserving original identifiers and names.
 */
export function mapCsvRowToCompany(row, rowNumber) {
  const rawCin = collapseWhitespace(row.company_number);
  const rawName = collapseWhitespace(row.name);

  if (!rawCin || !rawName) {
    return {
      company: null,
      issue: `Row ${rowNumber}: skipped because ${!rawCin ? 'company_number' : 'name'} is empty.`,
      flags: { skipped: true },
    };
  }

  const cinNormalized = normalizeCin(rawCin);
  const oldNameClean = collapseWhitespace(row.old_name);
  const oldName = oldNameClean || null;

  const stateClean = collapseWhitespace(row.state);
  const state = stateClean || 'Unknown';

  const statusClean = collapseWhitespace(row.status);
  const status = statusClean || 'Unknown';

  const incorporatedClean = collapseWhitespace(row.incorporated);
  const hasValidDate = incorporatedClean ? isValidIsoDate(incorporatedClean) : false;
  const incorporated = incorporatedClean || null;
  const incorporatedYear = hasValidDate
    ? Number.parseInt(incorporatedClean.slice(0, 4), 10)
    : null;

  const capital = parseCapital(row.paid_up_capital_inr);

  const flags = {
    skipped: false,
    missingOldName: oldName === null,
    missingState: !stateClean,
    missingStatus: !statusClean,
    missingDate: !incorporatedClean,
    invalidDate: Boolean(incorporatedClean && !hasValidDate),
    missingCapital: capital.value === null && !capital.invalid,
    invalidCapital: capital.invalid,
    nonStandardCin: !CIN_PATTERN.test(cinNormalized),
  };

  return {
    company: {
      // Original CSV identifiers & display text (whitespace-normalized only)
      cin: rawCin,
      name: rawName,
      oldName,
      state,
      incorporated,
      status,
      paidUpCapitalInr: capital.value,

      // Derived fields for lookup, search, and filtering
      cinNormalized,
      incorporatedYear,
      stateCode: cinNormalized.length >= 8 ? cinNormalized.slice(6, 8) : '',
      companyType: cinNormalized.length >= 15 ? cinNormalized.slice(12, 15) : '',
      nameNormalized: normalizeCompanyName(rawName),
      nameCore: extractCoreName(rawName),
      oldNameNormalized: oldName ? normalizeCompanyName(oldName) : null,
      oldNameCore: oldName ? extractCoreName(oldName) : null,
    },
    issue: null,
    flags,
  };
}

/**
 * Parse raw CSV text with PapaParse, validate dynamic headers, and compute
 * dataset stats and data-quality summaries from actual CSV values.
 */
export function parseCompaniesCsv(csvText) {
  if (!csvText || !csvText.trim()) {
    throw new Error('The companies CSV file is empty.');
  }

  // Guard against SPA dev-server HTML fallbacks served with HTTP 200 on missing files.
  const leading = csvText.trimStart().slice(0, 64).toLowerCase();
  if (leading.startsWith('<!doctype html') || leading.startsWith('<html')) {
    throw new Error(
      'Expected a CSV file at public/data/companies.csv, but received an HTML page instead.'
    );
  }

  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  });

  if (parsed.errors.length > 0) {
    const firstError = parsed.errors[0];
    const rowLabel = firstError.row !== undefined ? ` (row ${firstError.row + 2})` : '';
    throw new Error(`CSV parsing failed${rowLabel}: ${firstError.message}`);
  }

  const headers = parsed.meta.fields || [];
  if (headers.length === 0) {
    throw new Error('Could not detect any CSV column headers.');
  }

  const missingColumns = REQUIRED_CSV_COLUMNS.filter((col) => !headers.includes(col));
  if (missingColumns.length > 0) {
    throw new Error(
      `CSV is missing required column(s): ${missingColumns.join(', ')}. Found: ${headers.join(', ')}.`
    );
  }

  const companies = [];
  const byCin = new Map();
  const stateCounts = new Map();
  const statusCounts = new Map();
  const nameCounts = new Map();
  const warnings = [];

  const quality = {
    skippedRows: 0,
    duplicateCins: 0,
    duplicateNames: 0,
    missingOldNames: 0,
    missingStates: 0,
    missingStatuses: 0,
    missingDates: 0,
    invalidDates: 0,
    missingCapital: 0,
    invalidCapital: 0,
    nonStandardCins: 0,
  };

  parsed.data.forEach((row, index) => {
    const { company, issue, flags } = mapCsvRowToCompany(row, index + 2);

    if (flags.skipped) {
      quality.skippedRows += 1;
      warnings.push(issue);
      return;
    }

    if (flags.missingOldName) quality.missingOldNames += 1;
    if (flags.missingState) quality.missingStates += 1;
    if (flags.missingStatus) quality.missingStatuses += 1;
    if (flags.missingDate) quality.missingDates += 1;
    if (flags.invalidDate) quality.invalidDates += 1;
    if (flags.missingCapital) quality.missingCapital += 1;
    if (flags.invalidCapital) quality.invalidCapital += 1;
    if (flags.nonStandardCin) quality.nonStandardCins += 1;

    if (byCin.has(company.cinNormalized)) {
      quality.duplicateCins += 1;
      warnings.push(
        `Row ${index + 2}: duplicate CIN "${company.cin}" detected and skipped.`
      );
      return;
    }

    companies.push(company);
    byCin.set(company.cinNormalized, company);

    stateCounts.set(company.state, (stateCounts.get(company.state) || 0) + 1);
    statusCounts.set(company.status, (statusCounts.get(company.status) || 0) + 1);
    nameCounts.set(company.name, (nameCounts.get(company.name) || 0) + 1);
  });

  if (companies.length === 0) {
    throw new Error('The CSV loaded successfully, but contained no valid company records.');
  }

  for (const count of nameCounts.values()) {
    if (count > 1) quality.duplicateNames += 1;
  }

  const statuses = Array.from(statusCounts.keys()).sort((a, b) => {
    const ia = COMPANY_STATUS_ORDER.indexOf(a);
    const ib = COMPANY_STATUS_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  const statusBreakdown = statuses.map((status) => ({
    status,
    count: statusCounts.get(status) || 0,
  }));

  const activeCompanies = statusCounts.get('Active') || 0;
  const inactiveCompanies = companies.length - activeCompanies;
  const renamedCount = companies.length - quality.missingOldNames;

  return {
    headers,
    companies,
    byCin,
    states: Array.from(stateCounts.keys()).sort((a, b) => a.localeCompare(b)),
    statuses,
    stats: {
      totalCompanies: companies.length,
      activeCompanies,
      inactiveCompanies,
      statusBreakdown,
      stateCount: stateCounts.size,
      statusCount: statusCounts.size,
      renamedCount,
      missingOldNameCount: quality.missingOldNames,
    },
    quality,
    warnings,
  };
}

/**
 * Fetch and parse public/data/companies.csv asynchronously via PapaParse.
 */
export async function loadCompanies({ url = DEFAULT_CSV_URL, signal } = {}) {
  let response;
  try {
    response = await fetch(url, { signal });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error(
      `Network error while loading ${url}. Please check that the file is accessible and try again.`
    );
  }

  if (!response.ok) {
    throw new Error(
      `Unable to load ${url} (HTTP ${response.status} ${response.statusText || 'Error'}).`
    );
  }

  const csvText = await response.text();
  return parseCompaniesCsv(csvText);
}
