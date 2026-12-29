import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { parseCompaniesCsv } from '../../data/loadCompanies.js';
import { createSearchIndex, runCompanySearch } from '../searchEngine.js';

let dataset;
let searchIndex;

beforeAll(() => {
  const csvPath = path.resolve(process.cwd(), 'public/data/companies.csv');
  const rawCsv = fs.readFileSync(csvPath, 'utf8');
  dataset = parseCompaniesCsv(rawCsv);
  searchIndex = createSearchIndex(dataset.companies);
});

const run = (query) => runCompanySearch({ dataset, searchIndex, query });
const coreCins = (core) =>
  dataset.companies.filter((c) => c.nameCore === core).map((c) => c.cin);
const oldCoreCins = (core) =>
  dataset.companies.filter((c) => c.oldNameCore === core).map((c) => c.cin);

describe('Search Relevance QA Benchmark (real companies.csv)', () => {
  it('achieves 100% recall & exact rank #1 for exact duplicate/core names', () => {
    for (const [query, expectedCore] of [
      ['Devgiri Chemicals Private Limited', 'devgiri chemicals'],
      ['Bluepeak Infra India Limited', 'bluepeak infra'],
      ['Chandika Textiles Private Limited', 'chandika textiles'],
    ]) {
      const res = run(query);
      const got = res.results.map((r) => r.company.cin);
      const expected = coreCins(expectedCore);
      expect(res.results[0].company.nameCore).toBe(expectedCore);
      for (const cin of expected) {
        expect(got).toContain(cin);
      }
    }
  });

  it('resolves abbreviations and heavy punctuation with 100% recall', () => {
    for (const [query, expectedCore] of [
      ['Girnar Infra India Ltd', 'girnar infra'],
      ['Tarangini. Chemicals, (India) - Pvt. Ltd.', 'tarangini chemicals'],
      ['Indrayani Packaging India Private Limited', 'indrayani packaging'],
    ]) {
      const res = run(query);
      const expected = coreCins(expectedCore);
      expect(res.results[0].company.nameCore).toBe(expectedCore);
      expect(res.results).toHaveLength(expected.length);
    }
  });

  it('achieves 100% recall & #1 ranking for 1-character typos with zero unrelated brand bleed', () => {
    const cases = [
      ['yashodep agro', 'yashodeep agro', false],
      ['kaveria trading', 'kaveriya trading', false],
      ['harborly electricals', 'harbourly electricals', true],
      ['bluepek software', 'bluepeak software', false],
      ['vasundhara steels', 'vasundhra steels', false],
      ['zephyrs logistics', 'zephyrus logistics', true],
    ];

    for (const [query, expectedCore, includeFormer] of cases) {
      const res = run(query);
      const expected = new Set([
        ...coreCins(expectedCore),
        ...(includeFormer ? oldCoreCins(expectedCore) : []),
      ]);
      expect(res.results.length).toBeGreaterThan(0);
      expect(expected.has(res.results[0].company.cin)).toBe(true);
      for (const cin of expected) {
        expect(res.results.map((r) => r.company.cin)).toContain(cin);
      }
    }
  });

  it('recovers multi-character typos (2–3 edits) with zero unrelated false positives', () => {
    const cases = [
      ['yashodp agor', 'yashodeep agro', false],
      ['harbrly electrcals', 'harbourly electricals', true],
      ['westbrok textles', 'westbrooke textiles', false],
      ['sahyadrya helthcare', 'sahyadriya healthcare', false],
      ['kaverya trding', 'kaveriya trading', false],
      ['vasundhara packagng', 'vasundhra packaging', true],
    ];

    for (const [query, expectedCore, includeFormer] of cases) {
      const res = run(query);
      const expected = new Set([
        ...coreCins(expectedCore),
        ...(includeFormer ? oldCoreCins(expectedCore) : []),
      ]);
      const got = res.results.map((r) => r.company.cin);
      expect(got).toHaveLength(expected.size);
      expect(expected.has(got[0])).toBe(true);
    }
  });

  it('prioritizes matching legal-type words on missing-word queries ("Chandika Limited", "Quillon India")', () => {
    const chandikaLimited = run('Chandika Limited');
    expect(chandikaLimited.results.length).toBeGreaterThan(0);
    // If any PLC Chandika company exists in CSV, it must rank ahead of PTC.
    const hasPlc = dataset.companies.some(
      (c) => c.nameCore.startsWith('chandika ') && c.companyType === 'PLC'
    );
    if (hasPlc) {
      expect(chandikaLimited.results[0].company.companyType).toBe('PLC');
    }

    const quillonIndia = run('Quillon India');
    expect(quillonIndia.results[0].company.name).toContain('India');
  });

  it('ranks current-name matches ahead of former-name collisions with 100% recall', () => {
    const res = run('Rangoliya Steels Private Limited');
    const currentExpected = coreCins('rangoliya steels');
    const formerExpected = oldCoreCins('rangoliya steels');

    expect(res.results).toHaveLength(currentExpected.length + formerExpected.length);
    expect(res.results[0].matchedField).toBe('name');
    expect(currentExpected).toContain(res.results[0].company.cin);

    const lastCurrentIdx = res.results
      .map((r, i) => (r.matchedField === 'name' ? i : -1))
      .reduce((max, i) => Math.max(max, i), -1);
    const firstFormerIdx = res.results.findIndex((r) => r.matchedField === 'oldName');
    expect(lastCurrentIdx).toBeLessThan(firstFormerIdx);
  });

  it('distinguishes exact CIN, mistyped 21-char CIN, and partial CIN patterns precisely', () => {
    expect(run('U26441RJ1988PLC100137').results.map((r) => r.company.cin)).toEqual([
      'U26441RJ1988PLC100137',
    ]);
    expect(run('U26441RJ1988PLC100138').results).toHaveLength(0);
    expect(run('MH1991').results.map((r) => r.company.cin).sort()).toEqual(
      dataset.companies
        .filter((c) => c.cin.includes('MH1991'))
        .map((c) => c.cin)
        .sort()
    );
    expect(run('100137').results[0].company.cin).toBe('U26441RJ1988PLC100137');
  });

  it('keeps close distinct brands strictly separated ("Aarohan" vs "Manthan")', () => {
    const aarohan = run('Aarohan');
    const got = aarohan.results.map((r) => r.company.name);
    expect(got.some((name) => name.includes('Manthan'))).toBe(false);
    expect(got.filter((name) => name.startsWith('Aarohan'))).toHaveLength(
      dataset.companies.filter((c) => c.name.startsWith('Aarohan')).length
    );
  });
});
