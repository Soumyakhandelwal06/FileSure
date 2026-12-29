import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadCompanies, parseCompaniesCsv } from '../../data/loadCompanies.js';
import { createSearchIndex, runCompanySearch } from '../searchEngine.js';
import { MATCH_TIERS } from '../ranking.js';

let dataset;
let searchIndex;

beforeAll(() => {
  const csvPath = path.resolve(process.cwd(), 'public/data/companies.csv');
  const rawCsv = fs.readFileSync(csvPath, 'utf8');
  dataset = parseCompaniesCsv(rawCsv);
  searchIndex = createSearchIndex(dataset.companies);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const run = (query, options = {}) =>
  runCompanySearch({ dataset, searchIndex, query, ...options });

describe('Edge-case verification suite (13 scenarios)', () => {
  it('1. Empty search query returns all records cleanly without errors', () => {
    const res = run('');
    expect(res.queryMeta.kind).toBe('empty');
    expect(res.results).toHaveLength(600);
  });

  it('2. Search consisting only of spaces/tabs/newlines behaves as empty query', () => {
    const res = run('   \t   \n  ');
    expect(res.queryMeta.kind).toBe('empty');
    expect(res.results).toHaveLength(600);
  });

  it('3. Random non-matching text returns 0 real results (no fake fallback)', () => {
    const res = run('xkjqwzpplmvbnr');
    expect(res.queryMeta.kind).toBe('text');
    expect(res.results).toHaveLength(0);
  });

  it('4. Extremely long search query (500 chars) fails gracefully as invalid/too_long', () => {
    const res = run('a'.repeat(500));
    expect(res.queryMeta.kind).toBe('invalid');
    expect(res.queryMeta.reason).toBe('too_long');
    expect(res.queryMeta.message).toContain('120');
    expect(res.results).toHaveLength(0);
  });

  it('5a. Pure special characters and regex metacharacters never crash or hang', () => {
    for (const bad of ['!@#$%^&*()_+-=[]{}|;:,.<>?/~', '🔍🏢🚀', "'.*+?^${}()|[]\\"]) {
      const res = run(bad);
      expect(res.queryMeta.kind).toBe('invalid');
      expect(res.queryMeta.reason).toBe('no_searchable_chars');
      expect(res.results).toHaveLength(0);
    }
  });

  it('5b. Special characters around a valid name still match cleanly', () => {
    const res = run('***Chandika!!! (Textiles)***');
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0].company.name).toContain('Chandika Textiles');
  });

  it('5c. Special characters inside/trailing a valid CIN still match exact CIN', () => {
    const res = run('U63241-UP-2023-PTC-100000!');
    expect(res.queryMeta.kind).toBe('cin');
    expect(res.queryMeta.isFullCin).toBe(true);
    expect(res.results).toHaveLength(1);
    expect(res.results[0].company.cin).toBe('U63241UP2023PTC100000');
  });

  it('6a. Single digit prompts user for at least 2 digits instead of unexplained zero results', () => {
    const res = run('1');
    expect(res.queryMeta.kind).toBe('invalid');
    expect(res.queryMeta.reason).toBe('too_short_cin');
    expect(res.results).toHaveLength(0);
  });

  it('6b. Pasted "CIN: <value>" label resolves exact CIN match', () => {
    const res = run('CIN: U26441RJ1988PLC100137');
    expect(res.queryMeta.kind).toBe('cin');
    expect(res.queryMeta.isFullCin).toBe(true);
    expect(res.results).toHaveLength(1);
    expect(res.results[0].company.cin).toBe('U26441RJ1988PLC100137');
    expect(res.results[0].tier).toBe(MATCH_TIERS.EXACT_CIN);
  });

  it('6c. Numeric sequence, partial alphanumeric CIN, and unmatched digits work safely', () => {
    expect(run('100137').results[0].company.cin).toBe('U26441RJ1988PLC100137');
    expect(run('MH1991').results.every((r) => r.company.cin.includes('MH1991'))).toBe(true);
    expect(run('999999').results).toHaveLength(0);
  });

  it('7. Misspelled current and mid-word misspelled former names are found via Fuse.js', () => {
    expect(run('yashodep agro').results[0].company.name).toContain('Yashodeep Agro');
    const formerTypo = run('evrline foods');
    expect(formerTypo.results.length).toBeGreaterThan(0);
    expect(formerTypo.results[0].company.cin).toBe('U91543WB1991PTC100411');
    expect(formerTypo.results[0].matchedField).toBe('oldName');
  });

  it('8. Similar brands stay separated and duplicate exact names remain distinct', () => {
    const aarohan = run('Aarohan');
    expect(aarohan.results.some((r) => r.company.name.startsWith('Manthan'))).toBe(false);

    const devgiri = run('Devgiri Chemicals Private Limited').results.filter(
      (r) => r.company.name === 'Devgiri Chemicals Private Limited'
    );
    expect(devgiri).toHaveLength(5);
    expect(new Set(devgiri.map((r) => r.company.cin)).size).toBe(5);
  });

  it('9. Companies with missing previous company names (510 rows) load and search cleanly', () => {
    const missingOld = dataset.companies.filter((c) => c.oldName === null);
    expect(missingOld).toHaveLength(510);
    const hit = run(missingOld[0].cin);
    expect(hit.results).toHaveLength(1);
    expect(hit.results[0].company.oldName).toBeNull();
  });

  it('10. Missing state or status maps safely to "Unknown" without crashing filters', () => {
    const raw =
      'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr\n' +
      'U12345MH2020PTC000001,Missing Meta Pvt Ltd,,,2020-01-01,,';
    const customDs = parseCompaniesCsv(raw);
    expect(customDs.companies[0].state).toBe('Unknown');
    expect(customDs.companies[0].status).toBe('Unknown');
    expect(
      runCompanySearch({
        dataset: customDs,
        query: '',
        selectedState: 'Unknown',
        selectedStatus: 'Unknown',
      }).results
    ).toHaveLength(1);
  });

  it('11. Filters producing zero results preserve totalMatches and hiddenByFiltersCount', () => {
    const res = run('Everline Foods Pvt Ltd', {
      selectedState: 'Kerala',
      selectedStatus: 'Strike Off',
    });
    expect(res.results).toHaveLength(0);
    expect(res.totalMatches).toBe(1);
    expect(res.hiddenByFiltersCount).toBe(1);
  });

  it('12. Rapidly changing queries (200 sequential runs) finish quickly and deterministically', () => {
    const burst = [
      'c', 'ch', 'cha', 'chan', 'chand', 'chandi', 'chandika',
      'U26441RJ1988PLC100137', '???', '', 'everlin foods', 'a'.repeat(300),
      '100137', 'yashodep', 'CIN: U63241UP2023PTC100000',
    ];
    const start = performance.now();
    let finalRes;
    for (let i = 0; i < 200; i += 1) {
      finalRes = run(burst[i % burst.length]);
    }
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(1500);
    expect(finalRes.results.length).toBeGreaterThan(0);
  });

  it('13. CSV loading failure modes throw descriptive user-facing errors', async () => {
    const cases = [
      [async () => ({ ok: false, status: 404, statusText: 'Not Found', text: async () => '' }), 'HTTP 404'],
      [async () => ({ ok: false, status: 500, statusText: 'Internal Server Error', text: async () => '' }), 'HTTP 500'],
      [async () => { throw new TypeError('Failed to fetch'); }, 'Network error'],
      [async () => ({ ok: true, status: 200, text: async () => '   ' }), 'empty'],
      [async () => ({ ok: true, status: 200, text: async () => '<!doctype html><html></html>' }), 'HTML page'],
      [async () => ({ ok: true, status: 200, text: async () => 'foo,bar\n1,2' }), 'missing required column'],
      [async () => ({ ok: true, status: 200, text: async () => 'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr\n"U123,Unclosed' }), 'CSV parsing failed'],
    ];

    for (const [mockImpl, expectedSubstring] of cases) {
      vi.stubGlobal('fetch', mockImpl);
      await expect(loadCompanies({ url: '/data/companies.csv' })).rejects.toThrow(
        expectedSubstring
      );
    }
  });
});
