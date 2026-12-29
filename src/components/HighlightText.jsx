function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely highlight matching query tokens using pure React elements (no innerHTML).
 */
export default function HighlightText({
  text,
  query = '',
  highlightClassName = 'rounded-[2px] bg-[#EFF5FD] px-0.5 text-[#10243A]',
}) {
  if (!text) return null;

  const trimmed = String(query).trim();
  if (trimmed.length < 2) return text;

  const rawTokens = Array.from(
    new Set(
      trimmed
        .replace(/^cin[\s:#\-_/]*/i, '')
        .split(/[\s\-_/.,:;!?()]+/)
        .filter((token) => token.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);

  if (rawTokens.length === 0) return text;

  const pattern = new RegExp(`(${rawTokens.map(escapeRegex).join('|')})`, 'gi');
  const parts = String(text).split(pattern);

  if (parts.length <= 1) return text;

  return parts.map((part, index) => {
    const isMatch = index % 2 === 1;
    if (!isMatch) return part;
    return (
      <mark key={`${part}-${index}`} className={highlightClassName}>
        {part}
      </mark>
    );
  });
}
