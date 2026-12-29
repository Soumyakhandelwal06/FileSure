import { useEffect, useRef, useState } from 'react';
import { Check, Copy, History } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import HighlightText from './HighlightText.jsx';
import { formatCapitalCompact, formatDate } from '../utils/format.js';

const MATCH_BADGE_STYLES = {
  cin: 'border-[#10243A]/20 bg-[#10243A]/5 text-[#10243A]',
  oldName: 'border-[#315FCE]/25 bg-[#EFF5FD] text-[#264EB0]',
  name: 'border-[#E2E8F0] bg-[#F6F8FB] text-[#172B45]',
};

export default function CompanyCard({
  company,
  matchLabel = null,
  matchedField = null,
  query = '',
  onSelect,
}) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);
  const matchedFormerName = matchedField === 'oldName';

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyCin = async (event) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(company.cin);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API may be unavailable in insecure contexts.
    }
  };

  return (
    <article
      onClick={() => onSelect?.(company)}
      className={`flex cursor-pointer flex-col gap-3 rounded-lg border bg-white p-4 transition-colors duration-100 hover:border-[#6B9BEE] focus-within:border-[#315FCE] focus-within:ring-2 focus-within:ring-[#315FCE]/15 ${
        matchedFormerName ? 'border-[#E2E8F0] border-l-2 border-l-[#315FCE]' : 'border-[#E2E8F0]'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect?.(company);
            }}
            className="rounded text-left text-[14.5px] font-semibold leading-snug text-[#10243A] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/20"
          >
            <HighlightText text={company.name} query={query} />
          </button>

          {matchLabel ? (
            <div className="mt-1.5">
              <span
                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-none tracking-wide ${
                  MATCH_BADGE_STYLES[matchedField] ||
                  'border-[#E2E8F0] bg-[#F6F8FB] text-[#68788C]'
                }`}
              >
                {matchLabel}
              </span>
            </div>
          ) : null}
        </div>
        <StatusBadge status={company.status} />
      </div>

      {/* Monospace copyable CIN + entity code */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopyCin}
          title={copied ? 'Copied CIN' : 'Copy CIN'}
          aria-label={`Copy CIN ${company.cin}`}
          className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F6F8FB] px-2 py-1 font-mono text-[12px] font-medium text-[#10243A] transition-colors duration-150 hover:border-[#6B9BEE] hover:bg-[#EFF5FD] hover:text-[#315FCE] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/20"
        >
          <span className="truncate">
            <HighlightText text={company.cin} query={query} />
          </span>
          {copied ? (
            <Check className="h-3 w-3 shrink-0 text-[#07885E]" aria-hidden="true" />
          ) : (
            <Copy className="h-3 w-3 shrink-0 text-[#68788C]" aria-hidden="true" />
          )}
        </button>

        {company.companyType ? (
          <span className="rounded border border-[#E2E8F0] bg-[#F6F8FB] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#68788C]">
            {company.companyType}
          </span>
        ) : null}
      </div>

      {company.oldName ? (
        <p
          className={`flex items-start gap-1.5 text-xs ${
            matchedFormerName ? 'text-[#264EB0]' : 'text-[#68788C]'
          }`}
        >
          <History className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="min-w-0 leading-relaxed">
            Previously{' '}
            <span className="font-medium text-[#172B45]">
              <HighlightText text={company.oldName} query={query} />
            </span>
          </span>
        </p>
      ) : null}

      {/* Crisp 3-column aligned metadata grid */}
      <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-[#E2E8F0] pt-2.5 text-xs tabular-nums">
        <div className="min-w-0">
          <dt className="text-[10px] font-medium tracking-wide text-[#68788C] uppercase">
            State
          </dt>
          <dd className="mt-0.5 truncate font-medium text-[#172B45]">
            {company.state}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[10px] font-medium tracking-wide text-[#68788C] uppercase">
            Incorporated
          </dt>
          <dd className="mt-0.5 truncate font-medium text-[#172B45]">
            {formatDate(company.incorporated)}
          </dd>
        </div>
        <div className="min-w-0 text-right">
          <dt className="text-[10px] font-medium tracking-wide text-[#68788C] uppercase">
            Capital
          </dt>
          <dd className="mt-0.5 truncate font-medium text-[#172B45]">
            {formatCapitalCompact(company.paidUpCapitalInr)}
          </dd>
        </div>
      </dl>
    </article>
  );
}
