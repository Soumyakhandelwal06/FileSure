import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  Copy,
  History,
  Landmark,
  MapPin,
  X,
} from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import {
  formatCapitalCompact,
  formatCapitalFull,
  formatDate,
} from '../utils/format.js';

function formatEntityTypeCode(code) {
  if (code === 'PTC') return 'Private (PTC)';
  if (code === 'PLC') return 'Public (PLC)';
  return code || '—';
}

export default function CompanyDetailDrawer({ company, onClose }) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);
  const closeButtonRef = useRef(null);
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    setCopied(false);
  }, [company]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!company) return undefined;

    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [company, onClose]);

  const handleCopyCin = async () => {
    if (!company) return;
    try {
      await navigator.clipboard.writeText(company.cin);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments.
    }
  };

  const cinParts =
    company && company.cinNormalized.length === 21
      ? [
          {
            label: 'Listing',
            value:
              company.cinNormalized[0] === 'U'
                ? 'Unlisted (U)'
                : company.cinNormalized[0] === 'L'
                  ? 'Listed (L)'
                  : company.cinNormalized[0],
          },
          { label: 'NIC Code', value: company.cinNormalized.slice(1, 6) },
          { label: 'State Code', value: company.stateCode },
          { label: 'Inc. Year', value: company.cinNormalized.slice(8, 12) },
          { label: 'Type', value: formatEntityTypeCode(company.companyType) },
          { label: 'Sequence', value: company.cinNormalized.slice(15, 21) },
        ]
      : null;

  return (
    <AnimatePresence>
      {company ? (
        <motion.div
          key="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end justify-end bg-[#0B192B]/40 backdrop-blur-[2px] sm:items-stretch"
          role="dialog"
          aria-modal="true"
          aria-labelledby="company-drawer-title"
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            key="drawer-panel"
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 28 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-xl border-t border-[#E2E8F0] bg-white shadow-2xl sm:h-full sm:max-h-none sm:max-w-md sm:rounded-none sm:border-t-0 sm:border-l"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4 sm:px-6 sm:py-5">
              <div className="min-w-0">
                <StatusBadge status={company.status} />
                <h2
                  id="company-drawer-title"
                  className="mt-3 font-heading text-lg font-semibold leading-snug text-[#10243A]"
                >
                  {company.name}
                </h2>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close company details"
                className="rounded-lg p-1.5 text-[#68788C] transition-colors hover:bg-[#F6F8FB] hover:text-[#10243A] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/20"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              {/* CIN block */}
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F6F8FB] p-4">
                <p className="text-[11px] font-semibold tracking-wider text-[#68788C] uppercase">
                  Corporate Identification Number (CIN)
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-medium text-[#10243A] break-all">
                    {company.cin}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCin}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#172B45] transition-colors hover:border-[#315FCE] hover:text-[#315FCE] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/20"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#07885E]" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Previous name */}
              {company.oldName ? (
                <div className="flex items-start gap-3 rounded-lg border border-[#DCE8FB] bg-[#EFF5FD]/70 p-4">
                  <History className="mt-0.5 h-4 w-4 shrink-0 text-[#315FCE]" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-[#264EB0] uppercase">
                      Previous Registered Name
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#10243A]">{company.oldName}</p>
                  </div>
                </div>
              ) : (
                <p className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 text-xs text-[#68788C]">
                  No previous registered name recorded in the dataset.
                </p>
              )}

              {/* Core facts */}
              <dl className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-white">
                <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="flex items-center gap-2 text-[#68788C]">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    Registered state
                  </dt>
                  <dd className="font-medium text-[#172B45]">{company.state}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="flex items-center gap-2 text-[#68788C]">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    Incorporated on
                  </dt>
                  <dd className="font-medium text-[#172B45] tabular-nums">
                    {formatDate(company.incorporated)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="flex items-center gap-2 text-[#68788C]">
                    <Landmark className="h-4 w-4" aria-hidden="true" />
                    Paid-up capital
                  </dt>
                  <dd className="text-right tabular-nums">
                    <span className="block font-medium text-[#172B45]">
                      {formatCapitalCompact(company.paidUpCapitalInr)}
                    </span>
                    {company.paidUpCapitalInr !== null ? (
                      <span className="text-xs text-[#68788C]">
                        {formatCapitalFull(company.paidUpCapitalInr)}
                      </span>
                    ) : null}
                  </dd>
                </div>
              </dl>

              {/* Decoded CIN structure */}
              {cinParts ? (
                <div>
                  <h3 className="mb-2.5 text-[11px] font-semibold tracking-wider text-[#68788C] uppercase">
                    CIN Structure Breakdown
                  </h3>
                  <dl className="grid grid-cols-2 gap-2">
                    {cinParts.map(({ label, value }) => (
                      <div
                        key={label}
                        className="rounded-md border border-[#E2E8F0] bg-[#F6F8FB] px-3 py-2"
                      >
                        <dt className="text-[11px] text-[#68788C]">{label}</dt>
                        <dd className="mt-0.5 font-mono text-xs font-medium text-[#10243A]">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
            </div>

            {/* Footer */}
            <div className="border-t border-[#E2E8F0] bg-[#F6F8FB] px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-md bg-[#10243A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#16304D] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/30 focus:ring-offset-1"
              >
                Close details
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
