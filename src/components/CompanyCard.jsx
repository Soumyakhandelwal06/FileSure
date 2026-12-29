import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronRight,
  Copy,
  History,
  Landmark,
  MapPin,
} from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { formatCapitalCompact, formatDate } from '../utils/format.js';

const MATCH_BADGE_STYLES = {
  cin: 'border-navy-700/20 bg-navy-900/5 text-navy-900',
  oldName: 'border-blue-200 bg-blue-50 text-brand-700',
  name: 'border-slate-200 bg-slate-50 text-slate-600',
};

export default function CompanyCard({
  company,
  matchLabel = null,
  matchedField = null,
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

  const entityLabel =
    company.companyType === 'PLC'
      ? 'Public Ltd'
      : company.companyType === 'PTC'
        ? 'Private Ltd'
        : null;

  return (
    <article
      onClick={() => onSelect?.(company)}
      className={`group relative flex cursor-pointer flex-col gap-3.5 rounded-xl border bg-white p-4 shadow-2xs transition hover:border-blue-300 hover:shadow-md focus-within:border-blue-300 focus-within:ring-2 focus-within:ring-brand-100 sm:p-5 ${
        matchedFormerName ? 'border-blue-200' : 'border-slate-200'
      }`}
    >
      {/* Top row: name + match provenance + status */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold leading-snug text-navy-900 transition group-hover:text-brand-700 sm:text-base">
              {company.name}
            </h3>
            {matchLabel ? (
              <span
                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                  MATCH_BADGE_STYLES[matchedField] ||
                  'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                {matchLabel}
              </span>
            ) : null}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <button
              type="button"
              onClick={handleCopyCin}
              title="Copy CIN"
              aria-label={`Copy CIN ${company.cin}`}
              className="inline-flex items-center gap-1.5 rounded bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-600 ring-1 ring-slate-200/80 transition hover:bg-blue-50 hover:text-brand-700 hover:ring-blue-200 focus:outline-none focus:ring-2 focus:ring-brand-200"
            >
              <span>{company.cin}</span>
              {copied ? (
                <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3 text-slate-400" aria-hidden="true" />
              )}
            </button>
            {entityLabel ? (
              <span className="text-xs text-slate-400">{entityLabel}</span>
            ) : null}
          </div>
        </div>

        <div className="self-start">
          <StatusBadge status={company.status} />
        </div>
      </div>

      {/* Former registered name strip */}
      {company.oldName ? (
        <div
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
            matchedFormerName
              ? 'border-blue-200 bg-blue-50/70 text-navy-900'
              : 'border-slate-100 bg-slate-50 text-slate-600'
          }`}
        >
          <History
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
              matchedFormerName ? 'text-brand-600' : 'text-slate-400'
            }`}
            aria-hidden="true"
          />
          <span className="min-w-0 leading-relaxed">
            <span className="text-slate-500">Formerly </span>
            <span
              className={
                matchedFormerName ? 'font-semibold text-navy-900' : 'font-medium text-slate-800'
              }
            >
              {company.oldName}
            </span>
          </span>
        </div>
      ) : null}

      {/* Metadata footer */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 tabular-nums">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">State</dt>
            <dd className="font-medium text-slate-700">{company.state}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">Incorporated</dt>
            <dd>{formatDate(company.incorporated)}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Landmark className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">Paid-up capital</dt>
            <dd>{formatCapitalCompact(company.paidUpCapitalInr)}</dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect?.(company);
          }}
          aria-label={`View details for ${company.name} (${company.cin})`}
          className="inline-flex items-center gap-0.5 rounded text-xs font-medium text-brand-700 transition group-hover:translate-x-0.5 focus:outline-none focus:ring-2 focus:ring-brand-200"
        >
          <span>Details</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
