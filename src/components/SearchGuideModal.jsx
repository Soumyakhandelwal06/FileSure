import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Fingerprint, History, Search, SpellCheck, X } from 'lucide-react';

const TIPS = [
  {
    Icon: Search,
    title: 'Current legal names & partial queries',
    body: 'Search full or partial names. Abbreviations like "Pvt Ltd" match "Private Limited", and "(India)" matches "India".',
  },
  {
    Icon: History,
    title: 'Previous registered names',
    body: 'Search historical names recorded in the dataset. Former-name matches are tagged clearly and ranked below identical current names.',
  },
  {
    Icon: Fingerprint,
    title: 'Exact & partial CIN lookup',
    body: 'Paste a full 21-character CIN with or without spaces/hyphens, or search partial segments such as state + year or the 6-digit sequence. Mistyped full CINs never fuzzy-match another company.',
  },
  {
    Icon: SpellCheck,
    title: 'Typo tolerance',
    body: 'Powered by two-stage Fuse.js ranking tuned against the dataset to catch realistic spelling mistakes without introducing unrelated matches.',
  },
];

export default function SearchGuideModal({ isOpen, onClose, stats }) {
  const closeButtonRef = useRef(null);
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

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
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="guide-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B192B]/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="search-guide-title"
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            key="guide-panel"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-xl border border-[#E2E8F0] bg-white shadow-2xl sm:rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="search-guide-title"
                  className="font-heading text-base font-semibold text-[#10243A]"
                >
                  How FileSure search works
                </h2>
                <p className="mt-0.5 text-xs text-[#68788C]">
                  Press{' '}
                  <kbd className="rounded border border-[#E2E8F0] bg-[#F6F8FB] px-1.5 py-0.5 font-mono text-[10px]">
                    /
                  </kbd>{' '}
                  anytime to jump to the search bar.
                </p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close search guide"
                className="rounded-lg p-1.5 text-[#68788C] transition-colors hover:bg-[#F6F8FB] hover:text-[#10243A] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/20"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 px-5 py-5 sm:px-6">
              {TIPS.map(({ Icon, title, body }) => (
                <div key={title} className="flex items-start gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] bg-[#F6F8FB] text-[#10243A]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#172B45]">{title}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#68788C]">{body}</p>
                  </div>
                </div>
              ))}

              {stats ? (
                <div className="mt-2 rounded-lg border border-[#E2E8F0] bg-[#F6F8FB] px-4 py-3 text-xs text-[#68788C] tabular-nums">
                  <p className="font-semibold text-[#10243A]">Dataset coverage</p>
                  <p className="mt-1">
                    {stats.totalCompanies.toLocaleString('en-IN')} companies ·{' '}
                    {stats.activeCompanies.toLocaleString('en-IN')} active ·{' '}
                    {stats.inactiveCompanies.toLocaleString('en-IN')} inactive ·{' '}
                    {stats.renamedCount.toLocaleString('en-IN')} with a former name ·{' '}
                    {stats.stateCount} states / UTs.
                  </p>
                </div>
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
