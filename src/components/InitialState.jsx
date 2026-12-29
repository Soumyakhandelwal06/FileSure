import { Fingerprint, History, Search } from 'lucide-react';

const CAPABILITIES = [
  {
    Icon: Search,
    title: 'Intelligent company-name search',
    body: 'Handles abbreviations (Pvt Ltd), punctuation ((India)), prefixes, and spelling mistakes with exact matches ranked first.',
    iconClass: 'text-[#315FCE] bg-[#EFF5FD]',
  },
  {
    Icon: History,
    title: 'Previous-name discovery',
    body: 'Matches historical company names and flags provenance clearly, keeping identical current-name entities above former names.',
    iconClass: 'text-[#10243A] bg-[#F1F5F9]',
  },
  {
    Icon: Fingerprint,
    title: 'Exact CIN lookup',
    body: 'Supports full 21-digit CINs (with labels or dashes) plus state, year, and sequence segments without fuzzy wrong matches.',
    iconClass: 'text-[#10243A] bg-[#F1F5F9]',
  },
];

/**
 * Compact 3-column search-capabilities reference strip — secondary to search and results.
 */
export default function InitialState() {
  return (
    <section
      aria-label="Search capabilities"
      className="grid grid-cols-1 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-white md:grid-cols-3 md:divide-x md:divide-y-0"
    >
      {CAPABILITIES.map(({ Icon, title, body, iconClass }) => (
        <div key={title} className="flex items-start gap-3 px-4 py-4 sm:px-5">
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${iconClass}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[13px] font-semibold text-[#15283F]">{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#68788C]">{body}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
