import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, History } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import HighlightText from './HighlightText.jsx';
import { formatCapitalCompact, formatDate } from '../utils/format.js';

// Strict semantic mapping:
// - Emerald is reserved strictly for Active status & copy confirmation.
// - Blue (#315FCE) marks search-match provenance (current & former name).
// - Navy (#10243A) marks CIN identifier matches.
const MATCH_BADGE_STYLES = {
  cin: 'border-[#10243A]/20 bg-[#10243A]/5 text-[#10243A]',
  oldName: 'border-[#315FCE]/25 bg-[#EFF5FD] text-[#264EB0]',
  name: 'border-[#E2E8F0] bg-[#F6F8FB] text-[#172B45]',
};

function CinCopyButton({ cin, query }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async (event) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(cin);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API may be unavailable in insecure contexts.
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied CIN' : 'Copy CIN'}
      aria-label={`Copy CIN ${cin}`}
      className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F6F8FB] px-2 py-0.5 font-mono text-[12.5px] font-medium text-[#10243A] transition-colors duration-150 hover:border-[#6B9BEE] hover:bg-[#EFF5FD] hover:text-[#315FCE] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/20"
    >
      <span className="whitespace-nowrap">
        <HighlightText text={cin} query={query} />
      </span>
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 text-[#07885E]" aria-hidden="true" />
      ) : (
        <Copy className="h-3 w-3 shrink-0 text-[#68788C] transition-colors duration-150 group-hover:text-[#315FCE]" aria-hidden="true" />
      )}
    </button>
  );
}

/**
 * High-density corporate registry table with sticky headers, semantic colors,
 * and automatic duplicate-name disambiguation cue for CAs and legal teams.
 */
export default function CompanyTable({ items, query = '', onSelect }) {
  // Detect exact duplicate legal names present in the current view.
  const nameCounts = new Map();
  for (const { company } of items) {
    nameCounts.set(company.name, (nameCounts.get(company.name) || 0) + 1);
  }
  const hasDuplicateNames = Array.from(nameCounts.values()).some((count) => count > 1);

  return (
    <div>
      {hasDuplicateNames && query ? (
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#EFF5FD]/60 px-6 py-2 text-xs text-[#172B45]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#315FCE]" aria-hidden="true" />
          <span>
            Multiple entities share the same registered name. Verify{' '}
            <span className="font-semibold">CIN</span>,{' '}
            <span className="font-semibold">Registered State</span>, and{' '}
            <span className="font-semibold">Incorporated</span> date before relying on a record.
          </span>
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left lg:min-w-[980px]">
          <colgroup>
            <col className="w-[38%]" />
            <col className="w-[23%]" />
            <col className="w-[12%]" />
            <col className="hidden w-[10%] lg:table-column" />
            <col className="hidden w-[8%] lg:table-column" />
            <col className="w-[9%]" />
          </colgroup>
          <thead className="sticky top-0 z-10">
            <tr className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[12px] font-semibold tracking-[0.03em] text-[#68788C] uppercase">
              <th scope="col" className="py-3 pl-5 pr-4 lg:pl-6">
                Company Name
              </th>
              <th scope="col" className="px-3.5 py-3 whitespace-nowrap lg:px-4">
                CIN
              </th>
              <th scope="col" className="px-3.5 py-3 whitespace-nowrap lg:px-4">
                State
              </th>
              <th scope="col" className="hidden px-4 py-3 whitespace-nowrap lg:table-cell">
                Incorporated
              </th>
              <th scope="col" className="hidden px-4 py-3 text-right whitespace-nowrap lg:table-cell">
                Capital
              </th>
              <th scope="col" className="py-3 pl-3.5 pr-5 whitespace-nowrap lg:pl-4 lg:pr-6">
                Status
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E2E8F0]">
            {items.map(({ company, matchLabel, matchedField }) => {
              const matchedFormerName = matchedField === 'oldName';
              const isDuplicateName = (nameCounts.get(company.name) || 0) > 1;

              return (
                <tr
                  key={company.cin}
                  onClick={() => onSelect?.(company)}
                  className={`group cursor-pointer bg-white transition-colors duration-150 hover:bg-[#EFF5FD]/60 ${
                    matchedFormerName
                      ? 'border-l-2 border-l-[#315FCE]'
                      : 'border-l-2 border-l-transparent'
                  }`}
                >
                  {/* Company name + semantic match tag + former name */}
                  <td className="py-4 pl-4 pr-4 align-middle lg:pl-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect?.(company);
                        }}
                        className="rounded text-left text-[14px] font-semibold leading-snug text-[#10243A] transition-colors duration-150 group-hover:text-[#315FCE] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/20"
                      >
                        <HighlightText text={company.name} query={query} />
                      </button>

                      {matchLabel ? (
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10.5px] font-semibold leading-none tracking-wide ${
                            MATCH_BADGE_STYLES[matchedField] ||
                            'border-[#E2E8F0] bg-[#F6F8FB] text-[#68788C]'
                          }`}
                        >
                          {matchLabel}
                        </span>
                      ) : isDuplicateName && query ? (
                        <span className="inline-flex items-center rounded border border-[#E2E8F0] bg-[#F6F8FB] px-1.5 py-0.5 text-[10.5px] font-medium leading-none text-[#68788C]">
                          Shared name
                        </span>
                      ) : null}
                    </div>

                    {company.oldName ? (
                      <p
                        className={`mt-1.5 flex items-center gap-1.5 text-[12.5px] leading-snug ${
                          matchedFormerName ? 'text-[#264EB0]' : 'text-[#68788C]'
                        }`}
                      >
                        <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Previously{' '}
                          <span className="font-medium text-[#172B45]">
                            <HighlightText text={company.oldName} query={query} />
                          </span>
                        </span>
                      </p>
                    ) : null}
                  </td>

                  {/* High-visibility monospace CIN + PTC/PLC code */}
                  <td className="px-3.5 py-4 align-middle whitespace-nowrap lg:px-4">
                    <div className="flex items-center gap-2">
                      <CinCopyButton cin={company.cin} query={query} />
                      {company.companyType ? (
                        <span className="hidden rounded border border-[#E2E8F0] bg-[#F6F8FB] px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#68788C] xl:inline-flex">
                          {company.companyType}
                        </span>
                      ) : null}
                    </div>
                  </td>

                  {/* State */}
                  <td className="px-3.5 py-4 align-middle text-[13px] text-[#172B45] whitespace-nowrap lg:px-4">
                    {company.state}
                  </td>

                  {/* Incorporated */}
                  <td className="hidden px-4 py-4 align-middle text-[13px] font-medium text-[#172B45] whitespace-nowrap tabular-nums lg:table-cell">
                    {formatDate(company.incorporated)}
                  </td>

                  {/* Paid-up Capital */}
                  <td className="hidden px-4 py-4 text-right align-middle text-[13px] font-medium text-[#172B45] whitespace-nowrap tabular-nums lg:table-cell">
                    {formatCapitalCompact(company.paidUpCapitalInr)}
                  </td>

                  {/* Status */}
                  <td className="py-4 pl-3.5 pr-5 align-middle lg:pl-4 lg:pr-6">
                    <StatusBadge status={company.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
