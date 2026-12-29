import { Building2, CheckCircle2, History, MinusCircle } from 'lucide-react';

/**
 * Compact, light-surface registry summary bar — never overpowers search or results.
 * Every number is derived directly from the parsed CSV dataset.
 */
export default function StatsStrip({ stats }) {
  if (!stats) return null;

  const activePct = ((stats.activeCompanies / Math.max(stats.totalCompanies, 1)) * 100).toFixed(1);
  const items = [
    {
      label: 'Total companies',
      value: stats.totalCompanies.toLocaleString('en-IN'),
      sub: `${stats.stateCount} states`,
      Icon: Building2,
      dotClass: 'bg-[#315FCE]',
    },
    {
      label: 'Active',
      value: stats.activeCompanies.toLocaleString('en-IN'),
      sub: `${activePct}%`,
      Icon: CheckCircle2,
      dotClass: 'bg-[#07885E]',
    },
    {
      label: 'Inactive',
      value: stats.inactiveCompanies.toLocaleString('en-IN'),
      sub: 'Non-active',
      Icon: MinusCircle,
      dotClass: 'bg-amber-500',
    },
    {
      label: 'Previous names',
      value: stats.renamedCount.toLocaleString('en-IN'),
      sub: 'Renamed',
      Icon: History,
      dotClass: 'bg-[#10243A]',
    },
  ];

  return (
    <dl
      aria-label="Registry statistics"
      className="grid grid-cols-2 divide-x divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-[#F6F8FB]/75 sm:grid-cols-4 sm:divide-y-0"
    >
      {items.map(({ label, value, sub, dotClass }) => (
        <div key={label} className="px-4 py-3.5">
          <dt className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#68788C]">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
            <span className="truncate">{label}</span>
          </dt>
          <dd className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className="font-heading text-xl font-bold tracking-[-0.02em] text-[#10243A]">
              {value}
            </span>
            <span className="hidden text-[11px] text-[#68788C] lg:inline">{sub}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
