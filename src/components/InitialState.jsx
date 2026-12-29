import { ArrowRight, Fingerprint, History, Search } from 'lucide-react';

const CAPABILITIES = [
  {
    Icon: Search,
    title: 'Name & typo-tolerant search',
    description:
      'Matches current legal names, partial prefixes, and realistic misspellings across Pvt Ltd and (India) variants.',
  },
  {
    Icon: History,
    title: 'Previous name history',
    description:
      'Identify renamed entities instantly. Historical name matches are clearly labeled and distinguishable from current names.',
  },
  {
    Icon: Fingerprint,
    title: 'Exact & partial CIN lookup',
    description:
      'Paste a full 21-digit CIN or search by sequence digits and state/year codes without fuzzy false positives.',
  },
];

export default function InitialState({ stats, onBrowseAll }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {CAPABILITIES.map(({ Icon, title, description }) => (
          <div
            key={title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-navy-900">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="mt-3.5 text-sm font-semibold text-navy-900">{title}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{description}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
        <div className="text-xs text-slate-600 tabular-nums">
          <span className="font-semibold text-navy-900">
            {stats.totalCompanies.toLocaleString('en-IN')} companies indexed
          </span>
          <span className="mx-2 text-slate-300">·</span>
          <span>{stats.activeCompanies.toLocaleString('en-IN')} Active</span>
          <span className="mx-2 text-slate-300">·</span>
          <span>{stats.inactiveCompanies.toLocaleString('en-IN')} Inactive</span>
          <span className="mx-2 hidden text-slate-300 sm:inline">·</span>
          <span className="mt-1 block sm:mt-0 sm:inline">
            {stats.renamedCount.toLocaleString('en-IN')} with former names
          </span>
        </div>

        <button
          type="button"
          onClick={onBrowseAll}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-100"
        >
          <span>Browse all records</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
