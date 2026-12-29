import { motion } from 'framer-motion';
import { Fingerprint, History, Search } from 'lucide-react';

const CAPABILITIES = [
  {
    Icon: Search,
    title: 'Intelligent company-name search',
    body: 'Handles abbreviations (Pvt Ltd), punctuation ((India)), prefixes, and spelling mistakes with exact matches ranked first.',
    iconClass: 'text-[#315FCE] bg-[#EFF5FD] border-[#DCE8FB]',
    accentClass: 'bg-[#315FCE]',
  },
  {
    Icon: History,
    title: 'Previous-name discovery',
    body: 'Matches historical company names and flags provenance clearly, keeping identical current-name entities above former names.',
    iconClass: 'text-[#10243A] bg-[#F1F5F9] border-[#E2E8F0]',
    accentClass: 'bg-[#5B8DEF]',
  },
  {
    Icon: Fingerprint,
    title: 'Exact CIN lookup',
    body: 'Supports full 21-digit CINs (with labels or dashes) plus state, year, and sequence segments without fuzzy wrong matches.',
    iconClass: 'text-[#07885E] bg-[#EAF7F1] border-[#07885E]/20',
    accentClass: 'bg-[#07885E]',
  },
];

/**
 * Compact 3-column search-capabilities strip with scroll-triggered stagger and subtle hover lift.
 */
export default function InitialState() {
  return (
    <section
      aria-label="Search capabilities"
      className="grid grid-cols-1 divide-y divide-[#E2E8F0] overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(11,25,43,0.03)] md:grid-cols-3 md:divide-x md:divide-y-0"
    >
      {CAPABILITIES.map(({ Icon, title, body, iconClass, accentClass }, index) => (
        <motion.div
          key={title}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{
            duration: 0.4,
            delay: index * 0.07,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="group relative flex items-start gap-3.5 px-5 py-5 transition-colors duration-150 hover:bg-[#F6F8FB]/75"
        >
          {/* Subtle animated top accent bar on hover */}
          <span
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 transition-transform duration-200 group-hover:scale-x-100 ${accentClass}`}
          />
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-transform duration-200 group-hover:-translate-y-0.5 ${iconClass}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[13.5px] font-semibold text-[#10243A]">{title}</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#68788C]">{body}</p>
          </div>
        </motion.div>
      ))}
    </section>
  );
}
