/**
 * Seamless light-surface static fallback for the corporate-network constellation.
 * No opaque rectangle or widget chrome — integrates directly into the hero canvas.
 */
export default function CorporateNetworkFallback({ className = '' }) {
  return (
    <div
      className={`relative flex h-full w-full items-center justify-center ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 460 280"
        fill="none"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Subtle orbital ellipses */}
        <ellipse
          cx="230"
          cy="140"
          rx="156"
          ry="72"
          stroke="#315FCE"
          strokeOpacity="0.18"
          strokeWidth="1"
          transform="rotate(-12 230 140)"
        />
        <ellipse
          cx="230"
          cy="140"
          rx="108"
          ry="50"
          stroke="#07885E"
          strokeOpacity="0.18"
          strokeWidth="1"
          transform="rotate(14 230 140)"
        />

        {/* Delicate relationship lines */}
        <g stroke="#315FCE" strokeOpacity="0.24" strokeWidth="1">
          <line x1="230" y1="140" x2="128" y2="86" />
          <line x1="230" y1="140" x2="328" y2="80" />
          <line x1="230" y1="140" x2="348" y2="178" />
          <line x1="230" y1="140" x2="142" y2="196" />
          <line x1="128" y1="86" x2="328" y2="80" strokeOpacity="0.14" />
          <line x1="328" y1="80" x2="348" y2="178" strokeOpacity="0.18" />
          <line x1="142" y1="196" x2="348" y2="178" strokeOpacity="0.14" />
          <line x1="128" y1="86" x2="142" y2="196" strokeOpacity="0.14" />
          <line x1="230" y1="140" x2="226" y2="54" stroke="#07885E" strokeOpacity="0.3" />
          <line x1="142" y1="196" x2="78" y2="146" stroke="#07885E" strokeOpacity="0.24" />
          <line x1="328" y1="80" x2="390" y2="124" strokeOpacity="0.18" />
        </g>

        {/* Nodes */}
        <circle cx="78" cy="146" r="4" fill="#07885E" />
        <circle cx="128" cy="86" r="5" fill="#315FCE" />
        <circle cx="226" cy="54" r="4.5" fill="#07885E" />
        <circle cx="328" cy="80" r="5.5" fill="#10243A" />
        <circle cx="390" cy="124" r="3.5" fill="#315FCE" />
        <circle cx="348" cy="178" r="5" fill="#07885E" />
        <circle cx="142" cy="196" r="4.5" fill="#315FCE" />
        <circle cx="176" cy="118" r="2.5" fill="#6B9BEE" fillOpacity="0.7" />
        <circle cx="284" cy="166" r="2.5" fill="#6B9BEE" fillOpacity="0.7" />

        {/* Central translucent polyhedron */}
        <polygon
          points="230,108 260,140 230,172 200,140"
          fill="#315FCE"
          fillOpacity="0.1"
          stroke="#10243A"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <line x1="230" y1="108" x2="230" y2="172" stroke="#10243A" strokeOpacity="0.25" strokeWidth="1" />
        <line x1="200" y1="140" x2="260" y2="140" stroke="#07885E" strokeOpacity="0.4" strokeWidth="1" />
        <circle cx="230" cy="140" r="5.5" fill="#07885E" />
      </svg>
    </div>
  );
}
