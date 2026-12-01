export default function HeroTabletVisual() {
  return (
    <svg
      viewBox="0 0 280 155"
      className="h-32 w-56 shrink-0 sm:h-36 sm:w-64"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cbtScreenBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F4F8FF" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="140" cy="143" rx="112" ry="7" fill="#C7D7F5" opacity="0.55" />

      {/* Pen & ruler stationery cup on the right */}
      <rect x="208" y="64" width="6" height="32" rx="2" transform="rotate(-10 208 64)" fill="#1D4ED8" />
      <rect x="220" y="59" width="6" height="37" rx="2" transform="rotate(8 220 59)" fill="#0B3578" />
      <rect x="202" y="84" width="32" height="54" rx="5" fill="#1E3A8A" />
      <rect x="202" y="84" width="32" height="8" rx="3" fill="#2563EB" />
      <path d="M213 103l5 5 8-9" fill="none" stroke="#93C5FD" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Floating decorative mini UI card left */}
      <rect x="14" y="68" width="44" height="54" rx="8" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
      <rect x="21" y="77" width="30" height="5" rx="2.5" fill="#93C5FD" />
      <rect x="21" y="87" width="22" height="4" rx="2" fill="#CBD5E1" />
      <rect x="21" y="96" width="26" height="4" rx="2" fill="#CBD5E1" />
      <circle cx="36" cy="110" r="5" fill="#0A58ED" />

      {/* Main CBT Tablet */}
      <rect x="52" y="14" width="144" height="124" rx="12" fill="#0F2952" />
      <rect x="60" y="22" width="128" height="108" rx="7" fill="url(#cbtScreenBg)" />

      {/* Green verified circle badge inside screen */}
      <circle cx="124" cy="52" r="16" fill="#16A34A" />
      <path
        d="M117 52l4.5 4.5 9.5-9.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Screen title & lines */}
      <text
        x="124"
        y="84"
        textAnchor="middle"
        fill="#0B3578"
        fontSize="13.5"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, Arial, sans-serif"
      >
        CBT
      </text>
      <text
        x="124"
        y="99"
        textAnchor="middle"
        fill="#1E3A8A"
        fontSize="10"
        fontWeight="600"
        fontFamily="DM Sans, Arial, sans-serif"
      >
        Practice Exam
      </text>

      {/* Subtle option bars */}
      <rect x="82" y="109" width="84" height="5" rx="2.5" fill="#DBEAFE" />
      <rect x="92" y="118" width="64" height="4" rx="2" fill="#E2E8F0" />
    </svg>
  );
}
