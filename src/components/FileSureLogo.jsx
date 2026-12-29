/**
 * Minimal geometric FileSure mark — structured ledger bars inside deep navy.
 */
export default function FileSureLogo({ className = 'h-7 w-7' }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-md bg-[#10243A] ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M6 5h12v3H9.5v3H16v3H9.5v5H6V5Z"
          fill="#FFFFFF"
        />
        <rect x="14.5" y="16" width="3.5" height="3" rx="0.5" fill="#07885E" />
      </svg>
    </span>
  );
}
