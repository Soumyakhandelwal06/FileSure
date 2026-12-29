const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

/**
 * Format paid-up capital in compact Indian units (Cr / L), falling back to full INR.
 */
export function formatCapitalCompact(amount) {
  if (!Number.isFinite(amount)) return '—';
  if (amount >= 10_000_000) {
    return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  }
  if (amount >= 100_000) {
    return `₹${(amount / 100_000).toFixed(2)} L`;
  }
  return inrFormatter.format(amount);
}

/**
 * Format exact INR currency value.
 */
export function formatCapitalFull(amount) {
  if (!Number.isFinite(amount)) return '—';
  return inrFormatter.format(amount);
}

/**
 * Format an ISO date string (YYYY-MM-DD) for readable display.
 */
export function formatDate(isoDate) {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return dateFormatter.format(parsed);
}
