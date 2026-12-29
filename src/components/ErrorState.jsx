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
      className="rounded-xl border border-red-200 bg-white p-6 text-center shadow-2xs sm:p-8"
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-slate-900">{title}</h2>
      {message ? (
        <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-slate-600">
          {message}
        </p>
      ) : null}
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-700 focus:ring-offset-2"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
