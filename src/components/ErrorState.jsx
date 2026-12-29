import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function ErrorState({
  title = 'Unable to load company records',
  message,
  actionLabel,
  onAction,
}) {
  return (
    <div
      role="alert"
      className="animate-fade-in rounded-lg border border-red-200 bg-white p-7 text-center sm:p-9"
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-heading text-base font-semibold text-[#10243A]">{title}</h2>
      {message ? (
        <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-[#68788C]">
          {message}
        </p>
      ) : null}
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#315FCE] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#264EB0] focus:outline-none focus:ring-2 focus:ring-[#315FCE]/30 focus:ring-offset-1"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
