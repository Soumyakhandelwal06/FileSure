const STATUS_STYLES = {
  Active: {
    pill: 'border-[#07885E]/20 bg-[#EAF7F1] text-[#07885E]',
    dot: 'bg-[#07885E]',
  },
  Amalgamated: {
    pill: 'border-[#315FCE]/20 bg-[#EFF5FD] text-[#315FCE]',
    dot: 'bg-[#315FCE]',
  },
  'Strike Off': {
    pill: 'border-[#E2E8F0] bg-[#F6F8FB] text-[#68788C]',
    dot: 'bg-[#94A3B8]',
  },
  'Under Liquidation': {
    pill: 'border-amber-200 bg-amber-50 text-amber-800',
    dot: 'bg-amber-600',
  },
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || {
    pill: 'border-[#E2E8F0] bg-[#F6F8FB] text-[#68788C]',
    dot: 'bg-[#94A3B8]',
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium whitespace-nowrap ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
}
