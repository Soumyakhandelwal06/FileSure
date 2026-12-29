// Verified example queries sourced directly from public/data/companies.csv.
export const EXAMPLE_QUERIES = [
  { label: 'Yashodeep Agro', query: 'Yashodeep Agro', kind: 'Name' },
  { label: 'Everline Foods Pvt Ltd', query: 'Everline Foods Pvt Ltd', kind: 'Former' },
  { label: 'U26441RJ1988PLC100137', query: 'U26441RJ1988PLC100137', kind: 'CIN' },
  { label: 'harborly electricals', query: 'harborly electricals', kind: 'Typo' },
  { label: 'Girnar Infra India', query: 'Girnar Infra India Limited', kind: 'Format' },
];

export default function ExampleQueries({ onSelect, label = 'Try:' }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-xs">
      <span className="font-medium text-slate-500">{label}</span>
      {EXAMPLE_QUERIES.map((item) => (
        <button
          key={item.query}
          type="button"
          onClick={() => onSelect(item.query)}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-100"
        >
          <span
            className={
              item.kind === 'CIN'
                ? 'font-mono text-[11px] tracking-tight'
                : 'text-xs'
            }
          >
            {item.label}
          </span>
          <span className="text-[10px] font-normal text-slate-400">
            {item.kind}
          </span>
        </button>
      ))}
    </div>
  );
}
