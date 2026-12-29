const STATUS_STYLES = {
  Active: {
    pill: 'border-emerald-200/90 bg-emerald-50 text-emerald-800',
    dot: 'bg-emerald-600',
  },
  Amalgamated: {
    pill: 'border-blue-200/90 bg-blue-50 text-blue-800',
    dot: 'bg-blue-600',
  },
  'Strike Off': {
    pill: 'border-slate-200 bg-slate-100 text-slate-700',
    dot: 'bg-slate-500',
  },
  'Under Liquidation': {
    pill: 'border-amber-200/90 bg-amber-50 text-amber-800',
    dot: 'bg-amber-600',
  },
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || {
    pill: 'border-slate-200 bg-slate-100 text-slate-700',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
}
