export default function LoadingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-[1360px] space-y-6 px-4 py-8 sm:px-6 lg:px-8 xl:px-10"
    >
      <span className="sr-only">Loading Indian company registry records…</span>

      {/* Command header skeleton */}
      <div className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <div className="skeleton-shimmer h-7 w-72 rounded" />
            <div className="skeleton-shimmer h-4 w-96 max-w-full rounded" />
          </div>
          <div className="skeleton-shimmer h-14 w-full rounded-lg lg:w-[440px]" />
        </div>
        <div className="skeleton-shimmer h-12 w-full rounded-lg" />
      </div>

      {/* Registry table skeleton */}
      <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
        <div className="skeleton-shimmer h-11 border-b border-[#E2E8F0]" />
        <div className="divide-y divide-[#E2E8F0]">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center justify-between gap-4 px-6 py-4">
              <div className="skeleton-shimmer h-5 w-1/3 rounded" />
              <div className="skeleton-shimmer hidden h-5 w-44 rounded sm:block" />
              <div className="skeleton-shimmer hidden h-5 w-28 rounded md:block" />
              <div className="skeleton-shimmer h-5 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
