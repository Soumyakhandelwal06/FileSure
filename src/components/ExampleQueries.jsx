import { useMemo } from 'react';
import { motion } from 'framer-motion';

/**
 * Derive realistic, clickable example queries directly from the actual loaded dataset
 * (zero hardcoded company names or CINs).
 */
export function buildExampleQueries(dataset) {
  if (!dataset?.companies?.length) return [];

  const companies = dataset.companies;
  const examples = [];
  const usedQueries = new Set();

  const add = (label, query, kind) => {
    const key = query.trim().toLowerCase();
    if (!query || usedQueries.has(key)) return;
    usedQueries.add(key);
    examples.push({ label, query, kind });
  };

  // 1. Most frequent core name cluster (demonstrates disambiguation)
  const coreCounts = new Map();
  for (const company of companies) {
    if (!company.nameCore) continue;
    coreCounts.set(company.nameCore, (coreCounts.get(company.nameCore) || 0) + 1);
  }
  const topCoreEntry = Array.from(coreCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  if (topCoreEntry) {
    const titleCased = topCoreEntry[0]
      .split(' ')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    add(titleCased, titleCased, 'Name');
  }

  // 2. Real former company name (old_name)
  const renamed = companies.find((c) => Boolean(c.oldName));
  if (renamed) {
    add(renamed.oldName, renamed.oldName, 'Former');
  }

  // 3. Real 21-character CIN lookup
  const cinSample = companies.find((c) => c.companyType === 'PLC') || companies[0];
  if (cinSample) {
    add(cinSample.cin, cinSample.cin, 'CIN');
  }

  // 4. Realistic 1-character typo derived from a real company core name
  const typoSource = companies.find(
    (c) => c.nameCore && c.nameCore.includes(' ') && c.nameCore.split(' ')[0].length >= 7
  );
  if (typoSource) {
    const [brand, sector] = typoSource.nameCore.split(' ');
    const typoBrand = brand.replace(/([aeiou])\1/, '$1');
    const finalTypoBrand =
      typoBrand !== brand
        ? typoBrand
        : brand.slice(0, Math.floor(brand.length / 2)) +
          brand.slice(Math.floor(brand.length / 2) + 1);
    const typoQuery = `${finalTypoBrand} ${sector}`;
    add(typoQuery, typoQuery, 'Typo');
  }

  // 5. Parenthesized "(India)" record queried without parentheses
  const parenSample = companies.find((c) => c.name.includes('(India)'));
  if (parenSample) {
    const normalizedDisplay = parenSample.name.replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
    add(normalizedDisplay, normalizedDisplay, 'Format');
  }

  return examples;
}

export default function ExampleQueries({ dataset, onSelect, label = 'Try:' }) {
  const examples = useMemo(() => buildExampleQueries(dataset), [dataset]);

  if (examples.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
      <span className="shrink-0 text-xs font-medium text-[#68788C]">{label}</span>

      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
        {examples.map((item) => (
          <motion.button
            key={item.query}
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.12 }}
            onClick={() => onSelect(item.query)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs text-[#172B45] shadow-[0_1px_1px_rgba(11,25,43,0.03)] transition-colors duration-150 hover:border-[#5B8DEF]/55 hover:bg-[#EFF5FD] hover:text-[#315FCE] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/20"
          >
            <span className="text-[11px] font-medium text-[#68788C]">{item.kind}</span>
            <span className="text-[#CBD5E1]" aria-hidden="true">/</span>
            <span
              className={
                item.kind === 'CIN'
                  ? 'font-mono text-[11px] font-medium tracking-tight'
                  : 'font-medium whitespace-nowrap'
              }
            >
              {item.label}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
