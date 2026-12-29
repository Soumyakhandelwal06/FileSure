import { motion } from 'framer-motion';
import { useCountUp } from '../hooks/useCountUp.js';

function StatCell({ label, target, sub, dotClass, index }) {
  const { ref, value } = useCountUp(target, { duration: 800 });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.38,
        delay: index * 0.055,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="px-4 py-3.5 transition-colors duration-150 hover:bg-[#F6F8FB]/90 sm:px-5"
    >
      <dt className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#68788C]">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="mt-1 flex items-baseline gap-2 tabular-nums">
        <span className="font-heading text-2xl font-bold tracking-[-0.025em] text-[#10243A]">
          {value.toLocaleString('en-IN')}
        </span>
        <span className="hidden text-[11.5px] text-[#68788C] sm:inline">{sub}</span>
      </dd>
    </motion.div>
  );
}

/**
 * Refined light-surface KPI statistics strip with once-only count-up animation.
 * All figures are derived directly from the parsed CSV dataset.
 */
export default function StatsStrip({ stats }) {
  if (!stats) return null;

  const activePct = ((stats.activeCompanies / Math.max(stats.totalCompanies, 1)) * 100).toFixed(1);
  const inactivePct = ((stats.inactiveCompanies / Math.max(stats.totalCompanies, 1)) * 100).toFixed(1);
  const renamedPct = ((stats.renamedCount / Math.max(stats.totalCompanies, 1)) * 100).toFixed(1);

  const items = [
    {
      label: 'Total companies',
      target: stats.totalCompanies,
      sub: `${stats.stateCount} states`,
      dotClass: 'bg-[#315FCE]',
    },
    {
      label: 'Active',
      target: stats.activeCompanies,
      sub: `${activePct}%`,
      dotClass: 'bg-[#07885E]',
    },
    {
      label: 'Inactive',
      target: stats.inactiveCompanies,
      sub: `${inactivePct}%`,
      dotClass: 'bg-amber-500',
    },
    {
      label: 'Previous names',
      target: stats.renamedCount,
      sub: `${renamedPct}% renamed`,
      dotClass: 'bg-[#10243A]',
    },
  ];

  return (
    <dl
      aria-label="Registry statistics"
      className="grid grid-cols-2 divide-x divide-y divide-[#E2E8F0] overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(11,25,43,0.03)] sm:grid-cols-4 sm:divide-y-0"
    >
      {items.map((item, index) => (
        <StatCell key={item.label} {...item} index={index} />
      ))}
    </dl>
  );
}
