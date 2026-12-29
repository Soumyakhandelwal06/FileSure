import { BookOpen } from 'lucide-react';
import FileSureLogo from './FileSureLogo.jsx';

export default function Header({
  totalCompanies = 0,
  onOpenGuide,
  onResetHome,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-4 px-4 sm:h-15 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={onResetHome}
            className="flex items-center gap-2.5 rounded-md text-left focus:outline-none focus:ring-2 focus:ring-[#315FCE]/25"
          >
            <FileSureLogo className="h-7 w-7" />
            <span className="flex items-baseline gap-0.5 leading-none">
              <span className="font-heading text-[16px] font-bold tracking-[-0.02em] text-[#10243A]">
                FileSure
              </span>
              <span className="text-[11px] font-medium text-[#68788C]">.in</span>
            </span>
          </button>

          <nav aria-label="Workspace sections" className="hidden items-center gap-1 md:flex">
            <button
              type="button"
              onClick={onResetHome}
              className="rounded-md bg-[#EFF5FD] px-2.5 py-1 text-xs font-semibold text-[#315FCE] transition-colors hover:bg-[#DCE8FB]"
            >
              Company Registry
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {totalCompanies > 0 ? (
            <div className="hidden items-center gap-2 border-r border-[#E2E8F0] pr-3 text-xs text-[#68788C] tabular-nums sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#07885E]" aria-hidden="true" />
              <span>
                <span className="font-semibold text-[#172B45]">
                  {totalCompanies.toLocaleString('en-IN')}
                </span>{' '}
                indexed records
              </span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#172B45] transition-colors hover:border-[#6B9BEE] hover:bg-[#EFF5FD] hover:text-[#315FCE] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/20"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#68788C]" aria-hidden="true" />
            <span>Search guide</span>
          </button>
        </div>
      </div>
    </header>
  );
}
