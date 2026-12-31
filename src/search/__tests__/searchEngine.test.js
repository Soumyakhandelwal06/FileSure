import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, beforeAll } from 'vitest';
import { parseCompaniesCsv } from '../../data/loadCompanies.js';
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

function search(query, options = {}) {
  return runCompanySearch({
    dataset,
    searchIndex,
    query,
    ...options,
  });
}

describe('Company Search Engine (actual 600-row companies.csv)', () => {
  describe('Empty & invalid queries', () => {
    it('returns all 600 companies on empty query', () => {
      const res = search('');
      expect(res.queryMeta.kind).toBe('empty');
      expect(res.results).toHaveLength(600);
    });

    it('treats whitespace-only query as empty', () => {
      const res = search('     ');
      expect(res.queryMeta.kind).toBe('empty');
      expect(res.results).toHaveLength(600);
    });

    it('flags punctuation-only input as invalid with zero results', () => {
      const res = search('??? --- ()');
      expect(res.queryMeta.kind).toBe('invalid');
      expect(res.results).toHaveLength(0);
    });

    it('returns zero results for unrelated gibberish text', () => {
      const res = search('zzzzqqqqxxxx');
      expect(res.results).toHaveLength(0);
    });

    it('handles boilerplate-only queries without collapsing to zero', () => {
      const res = search('India');
      expect(res.queryMeta.kind).toBe('boilerplate_only');
      expect(res.results.length).toBeGreaterThan(0);
    });
  });

  describe('Exact company-name matching & normalization', () => {
    it('ranks exact current-name matches first and preserves original display text', () => {
      const res = search('Chandika Textiles Private Limited');
      expect(res.results.length).toBeGreaterThanOrEqual(3);
      expect(res.results[0].company.name).toBe('Chandika Textiles Private Limited');
      expect(res.results[0].tier).toBe(MATCH_TIERS.EXACT_CURRENT_NAME);
      expect(res.results[0].matchLabel).toBe('Current Name');
    });

    it('handles case differences, extra spaces, and punctuation', () => {
      const res = search('   girnar   infra   (india)   limited  ');
      expect(res.results[0].company.cin).toBe('U75355DL2019PLC103562');
      expect(res.results[0].company.name).toBe('Girnar Infra (India) Limited');
    });

    it('matches unparenthesized query to parenthesized "(India)" name while preferring literal match', () => {
      const res = search('Indrayani Packaging India Private Limited');
      const names = res.results.slice(0, 2).map((r) => r.company.name);
      expect(names[0]).toBe('Indrayani Packaging India Private Limited');
      expect(names).toContain('Indrayani Packaging (India) Private Limited');
    });

    it('expands Pvt Ltd abbreviations to match Private Limited records', () => {
      const res = search('Chandika Textiles Pvt Ltd');
      expect(res.results[0].company.name).toBe('Chandika Textiles Private Limited');
      expect(res.results[0].tier).toBe(MATCH_TIERS.EXACT_CURRENT_NAME);
    });
  });

  describe('Partial company-name matching', () => {
    it('matches brand prefix queries with prefix hits before fuzzy hits', () => {
      const res = search('yasho');
      expect(res.results.length).toBeGreaterThan(0);
      expect(res.results[0].company.name.startsWith('Yashodeep')).toBe(true);
      expect(res.results[0].tier).toBe(MATCH_TIERS.PREFIX_CURRENT_NAME);
    });

    it('matches multi-token partial queries across brand and sector', () => {
      const res = search('blue chem');
      expect(res.results.length).toBeGreaterThan(0);
      expect(res.results[0].company.name).toContain('Bluepeak Chemicals');
    });

    it('ranks exact core match above longer partial matches', () => {
      const res = search('Yashodeep Agro');
      expect(res.results.length).toBeGreaterThan(0);
      expect(res.results[0].company.nameCore).toBe('yashodeep agro');
      expect(res.results[0].tier).toBe(MATCH_TIERS.CORE_CURRENT_NAME);

      const coreIndices = res.results
        .map((r, i) => (r.tier === MATCH_TIERS.CORE_CURRENT_NAME ? i : -1))
        .filter((i) => i >= 0);
      const nonCoreIndices = res.results
        .map((r, i) => (r.tier > MATCH_TIERS.CORE_CURRENT_NAME ? i : -1))
        .filter((i) => i >= 0);
      if (nonCoreIndices.length > 0) {
        expect(Math.max(...coreIndices)).toBeLessThan(Math.min(...nonCoreIndices));
      }
    });
  });

  describe('Misspelled / fuzzy matching (Fuse.js)', () => {
    it.each([
      ['yashodep agro', 'Yashodeep Agro'],
      ['kaveria trading', 'Kaveriya Trading'],
      ['harborly electricals', 'Harbourly Electricals'],
      ['sahyadria healthcare', 'Sahyadriya Healthcare'],
      ['bluepek software', 'Bluepeak Software'],
      ['vasundhara steels', 'Vasundhra Steels'],
      ['quilon packaging', 'Quillon Packaging'],
      ['zephyrs logistics', 'Zephyrus Logistics'],
    ])('finds "%s" -> top hit contains "%s"', (query, expectedSubstring) => {
      const res = search(query);
      expect(res.results.length).toBeGreaterThan(0);
      expect(res.results[0].company.name).toContain(expectedSubstring);
    });

    it('finds misspelled former company name ("everlin foods" -> Everline Foods Pvt Ltd)', () => {
      const res = search('everlin foods');
      expect(res.results.length).toBeGreaterThan(0);
      const top = res.results[0];
      expect(top.company.cin).toBe('U91543WB1991PTC100411');
      expect(top.company.oldName).toBe('Everline Foods Pvt Ltd');
      expect(top.matchedField).toBe('oldName');
    });
  });

  describe('Previous company names (old_name)', () => {
    it('finds a renamed company by exact former name and marks provenance', () => {
      const res = search('Everline Foods Pvt Ltd');
      const hit = res.results.find((r) => r.company.cin === 'U91543WB1991PTC100411');
      expect(hit).toBeDefined();
      expect(hit.company.name).toBe('Quillon Agro India Private Limited');
      expect(hit.company.oldName).toBe('Everline Foods Pvt Ltd');
      expect(hit.matchedField).toBe('oldName');
      expect(hit.matchLabel).toBe('Former Name');
    });

    it('matches full legal form ("Everline Foods Private Limited") against abbreviated old_name', () => {
      const res = search('Everline Foods Private Limited');
      const hit = res.results.find((r) => r.company.cin === 'U91543WB1991PTC100411');
      expect(hit).toBeDefined();
      expect(hit.matchedField).toBe('oldName');
    });

    it('ranks exact current-name matches ahead of former-name matches on collisions', () => {
      const res = search('Rangoliya Steels Private Limited');
      const firstCurrentIdx = res.results.findIndex((r) => r.matchedField === 'name');
      const firstFormerIdx = res.results.findIndex((r) => r.matchedField === 'oldName');
      expect(firstFormerIdx).toBeGreaterThanOrEqual(0);
      if (firstCurrentIdx >= 0) {
        expect(firstCurrentIdx).toBeLessThan(firstFormerIdx);
      }
    });
  });

  describe('CIN / company number matching', () => {
    it('returns exact CIN match as the sole #1 result', () => {
      const res = search('U26441RJ1988PLC100137');
      expect(res.queryMeta.kind).toBe('cin');
      expect(res.results).toHaveLength(1);
      expect(res.results[0].company.cin).toBe('U26441RJ1988PLC100137');
      expect(res.results[0].tier).toBe(MATCH_TIERS.EXACT_CIN);
      expect(res.results[0].matchLabel).toBe('CIN Match');
    });

    it('handles lowercase CIN queries with spaces or hyphens', () => {
      const res = search('u26441-rj-1988 plc 100137');
      expect(res.results).toHaveLength(1);
      expect(res.results[0].company.cin).toBe('U26441RJ1988PLC100137');
    });

    it('does NOT fuzzy-match a mistyped 21-char CIN to another company', () => {
      const res = search('U26441RJ1988PLC100138'); // last digit altered
      expect(res.queryMeta.kind).toBe('cin');
      expect(res.queryMeta.isFullCin).toBe(true);
      expect(res.results).toHaveLength(0);
    });

    it('supports partial CIN search by sequence suffix', () => {
      const res = search('100137');
      expect(res.queryMeta.kind).toBe('cin');
      expect(res.results.length).toBeGreaterThanOrEqual(1);
      expect(res.results[0].company.cin).toBe('U26441RJ1988PLC100137');
      expect(res.results[0].tier).toBe(MATCH_TIERS.PARTIAL_CIN);
    });

    it('supports partial CIN search by state + year', () => {
      const res = search('MH1991');
      expect(res.results.length).toBeGreaterThan(0);
      expect(res.results.every((r) => r.company.cin.includes('MH1991'))).toBe(true);
    });
  });

  describe('Similar company names & disambiguation', () => {
    it('does not pollute "Aarohan" results with similar unrelated brand "Manthan"', () => {
      const res = search('Aarohan');
      expect(res.results.length).toBeGreaterThan(0);
      const topTen = res.results.slice(0, 10);
      expect(topTen.every((r) => r.company.name.startsWith('Aarohan'))).toBe(true);
      expect(res.results.some((r) => r.company.name.startsWith('Manthan'))).toBe(false);
    });

    it('keeps all distinct CIN records for duplicated exact names with deterministic ordering', () => {
      const res1 = search('Devgiri Chemicals Private Limited');
      const res2 = search('Devgiri Chemicals Private Limited');
      const exactHits = res1.results.filter(
        (r) => r.company.name === 'Devgiri Chemicals Private Limited'
      );
      expect(exactHits).toHaveLength(5);
      expect(new Set(exactHits.map((r) => r.company.cin)).size).toBe(5);
      expect(res1.results.map((r) => r.company.cin)).toEqual(
        res2.results.map((r) => r.company.cin)
      );
    });

    it('never returns duplicate company rows for a single query', () => {
      const res = search('Everline');
      const cins = res.results.map((r) => r.company.cin);
      expect(new Set(cins).size).toBe(cins.length);
    });
  });

  describe('Combined search and filters', () => {
    it('loads unique states and statuses from the actual CSV and parses CIN stateCode accurately', () => {
      expect(dataset.states).toHaveLength(10);
      expect(dataset.statuses).toEqual([
        'Active',
        'Under Liquidation',
        'Amalgamated',
        'Strike Off',
      ]);
      expect(dataset.companies).toHaveLength(600);
      expect(dataset.byCin.get('U63241UP2023PTC100000').stateCode).toBe('UP');
      expect(
        dataset.companies.every((c) => c.stateCode === c.cinNormalized.slice(6, 8))
      ).toBe(true);
    });

    it('combines search query with state and status filters and tracks hidden matches', () => {
      const unfiltered = search('Kaveriya Trading Private Limited');
      const filtered = search('Kaveriya Trading Private Limited', {
        selectedState: 'Maharashtra',
        selectedStatus: 'Strike Off',
      });

      expect(filtered.results.length).toBeGreaterThan(0);
      expect(filtered.results.every((r) => r.company.state === 'Maharashtra')).toBe(true);
      expect(filtered.results.every((r) => r.company.status === 'Strike Off')).toBe(true);
      expect(filtered.hiddenByFiltersCount).toBe(
        unfiltered.totalMatches - filtered.results.length
      );
    });

    it('computes dynamic stateFacets and statusFacets accurately across combined filters', () => {
      const res = search('', { selectedState: 'Maharashtra' });
      const statusSum = res.statusFacets.reduce((sum, entry) => sum + entry.count, 0);
      expect(statusSum).toBe(60);

      const allStateSum = res.stateFacets.reduce((sum, entry) => sum + entry.count, 0);
      expect(allStateSum).toBe(600);
    });

    it('filters immediately without mutating the original dataset', () => {
      const frozenCompanies = dataset.companies.map((c) => Object.freeze({ ...c }));
      Object.freeze(frozenCompanies);
      const frozenDataset = Object.freeze({
        ...dataset,
        companies: frozenCompanies,
      });

      const res = runCompanySearch({
        dataset: frozenDataset,
        searchIndex,
        query: 'Everline',
        selectedState: 'Gujarat',
        selectedStatus: 'Active',
      });

      expect(frozenDataset.companies).toHaveLength(600);
      expect(res.results.every((r) => r.company.state === 'Gujarat')).toBe(true);
      expect(res.results.every((r) => r.company.status === 'Active')).toBe(true);
    });

    it('handles missing state or status values safely via "Unknown" fallback', () => {
      const incompleteCompanies = [
        {
          cin: 'U00000XX2024PTC000001',
          cinNormalized: 'U00000XX2024PTC000001',
          name: 'Alpha Test Private Limited',
          oldName: null,
          state: null,
          status: '',
          incorporated: '2024-01-01',
          incorporatedYear: 2024,
          paidUpCapitalInr: 1000000,
          nameNormalized: 'alpha test private limited',
          nameCore: 'alpha test',
          oldNameNormalized: null,
          oldNameCore: null,
        },
        {
          cin: 'U00000MH2024PTC000002',
          cinNormalized: 'U00000MH2024PTC000002',
          name: 'Beta Test Private Limited',
          oldName: null,
          state: 'Maharashtra',
          status: 'Active',
          incorporated: '2024-01-01',
          incorporatedYear: 2024,
          paidUpCapitalInr: 1000000,
          nameNormalized: 'beta test private limited',
          nameCore: 'beta test',
          oldNameNormalized: null,
          oldNameCore: null,
        },
      ];

      const miniDataset = {
        companies: incompleteCompanies,
        byCin: new Map(incompleteCompanies.map((c) => [c.cinNormalized, c])),
        states: ['Maharashtra', 'Unknown'],
        statuses: ['Active', 'Unknown'],
      };

      const unknownRes = runCompanySearch({
        dataset: miniDataset,
        query: '',
        selectedState: 'Unknown',
        selectedStatus: 'Unknown',
      });
      expect(unknownRes.results).toHaveLength(1);
      expect(unknownRes.results[0].company.cin).toBe('U00000XX2024PTC000001');

      const activeRes = runCompanySearch({
        dataset: miniDataset,
        query: '',
        selectedState: 'Maharashtra',
        selectedStatus: 'Active',
      });
      expect(activeRes.results).toHaveLength(1);
      expect(activeRes.results[0].company.cin).toBe('U00000MH2024PTC000002');
    });

    it('covers all 10 states and all 4 statuses summing exactly to 600 records', () => {
      const stateTotal = dataset.states.reduce(
        (sum, st) => sum + search('', { selectedState: st }).results.length,
        0
      );
      expect(stateTotal).toBe(600);

      const statusTotal = dataset.statuses.reduce(
        (sum, s) => sum + search('', { selectedStatus: s }).results.length,
        0
      );
      expect(statusTotal).toBe(600);
    });

    it('supports all sort options (including A-Z and Z-A) without mutating source order', () => {
      const originalOrder = dataset.companies.map((c) => c.cin);

      const asc = search('', { sortBy: 'name' }).results;
      const desc = search('', { sortBy: 'name_desc' }).results;
      expect(asc[0].company.name.localeCompare(asc.at(-1).company.name)).toBeLessThan(0);
      expect(desc[0].company.name.localeCompare(desc.at(-1).company.name)).toBeGreaterThan(0);
      expect(asc[0].company.name).toBe(desc.at(-1).company.name);

      const newest = search('', { sortBy: 'newest' }).results;
      const oldest = search('', { sortBy: 'oldest' }).results;
      expect(newest[0].company.incorporated >= newest.at(-1).company.incorporated).toBe(true);
      expect(oldest[0].company.incorporated <= oldest.at(-1).company.incorporated).toBe(true);

      const capital = search('', { sortBy: 'capital_desc' }).results;
      expect(capital[0].company.paidUpCapitalInr).toBeGreaterThanOrEqual(
        capital.at(-1).company.paidUpCapitalInr
      );

      expect(dataset.companies.map((c) => c.cin)).toEqual(originalOrder);
    });

    it('paginates all 600 records cleanly in slices of 20 with zero duplicates or gaps', () => {
      const pageSize = 20;
      const all = search('', { sortBy: 'name' }).results;
      const seen = new Set();

      for (let start = 0; start < all.length; start += pageSize) {
        const page = all.slice(start, start + pageSize);
        expect(page.length).toBeLessThanOrEqual(pageSize);
        for (const entry of page) {
          expect(seen.has(entry.company.cin)).toBe(false);
          seen.add(entry.company.cin);
        }
      }

      expect(seen.size).toBe(600);
    });

    it('handles transposed typos, Unicode queries, and invalid 21-char CINs safely', () => {
      expect(search('cahndika textiles').results[0].company.name).toContain('Chandika Textiles');
      expect(search('blupeaek software').results[0].company.name).toContain('Bluepeak Software');
      expect(search('evrelin foods').results[0].company.cin).toBe('U91543WB1991PTC100411');

      for (const unicodeQuery of ['चाँदिका', 'café', '日本語']) {
        const res = search(unicodeQuery);
        expect(res.queryMeta.kind).toBe('text');
        expect(res.results).toHaveLength(0);
      }

      const invalidCin = search('U12345XX9999ZZZ000000');
      expect(invalidCin.queryMeta.kind).toBe('cin');
      expect(invalidCin.queryMeta.isFullCin).toBe(true);
      expect(invalidCin.results).toHaveLength(0);
    });
  });
});
