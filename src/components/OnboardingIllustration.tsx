export function OnboardingIllustration() {
  return (
    <svg
      viewBox="0 0 240 206"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Ward map illustration showing pins for bad smell, dirty water, and illness"
      className="mx-auto h-auto max-h-[24dvh] min-h-[112px] w-auto max-w-full sm:max-h-48"
    >
      {/* Soft warm halo behind map */}
      <ellipse cx="120" cy="108" rx="106" ry="78" fill="#F6EFE0" />

      {/* Cheerful yellow sparkle accents at top-right */}
      <path
        d="M198 18L202 8M207 28L217 20M210 40L221 39"
        stroke="#F2C94C"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Bigger Squarish Map Card */}
      <rect
        x="36"
        y="18"
        width="168"
        height="168"
        rx="16"
        fill="#FFFFFF"
        stroke="#1C1B18"
        strokeWidth="2"
      />

      {/* Map interior details */}
      <g>
        {/* Subtle pale-green park blocks */}
        <rect x="46" y="28" width="44" height="34" rx="6" fill="#E9F2DD" />
        <rect x="138" y="136" width="54" height="38" rx="6" fill="#E9F2DD" />
        <rect x="48" y="140" width="40" height="34" rx="6" fill="#F3EFE4" />
        <rect x="148" y="28" width="44" height="30" rx="6" fill="#F3EFE4" />

        {/* Subtle blue water line running diagonally */}
        <path
          d="M44 156C74 134 96 108 114 76C126 54 140 38 158 26"
          stroke="#DCEEF7"
          strokeWidth="15"
          strokeLinecap="round"
        />

        {/* Road grid lines */}
        <path
          d="M44 102H196M106 26V178M148 70H196"
          stroke="#EFECE3"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>

      {/* PIN 1 (Left): BAD SMELL (Yellow with wavy lines) — compact size */}
      <g transform="translate(76, 86) scale(0.76) translate(-80, -84)">
        <ellipse cx="80" cy="122" rx="10" ry="3" fill="#1C1B18" fillOpacity="0.12" />
        <path
          d="M80 62C67.8 62 58 71.8 58 84C58 99.5 80 120 80 120C80 120 102 99.5 102 84C102 71.8 92.2 62 80 62Z"
          fill="#FBE073"
          stroke="#1C1B18"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <circle
          cx="80"
          cy="84"
          r="12.5"
          fill="#FFFDF7"
          stroke="#1C1B18"
          strokeWidth="2"
        />
        <path
          d="M74 80.5C76 79 78 82 80 80.5C82 79 84 82 86 80.5M74 85C76 83.5 78 86.5 80 85C82 83.5 84 86.5 86 85M74 89.5C76 88 78 91 80 89.5C82 88 84 91 86 89.5"
          stroke="#1C1B18"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </g>

      {/* PIN 2 (Center-bottom): CONTAMINATION ALERT (Orange with !) — compact size */}
      <g transform="translate(122, 114) scale(0.76) translate(-122, -107)">
        <ellipse cx="122" cy="146" rx="11" ry="3.2" fill="#1C1B18" fillOpacity="0.14" />
        <path
          d="M122 84C109.2 84 99 94.2 99 107C99 123 122 144 122 144C122 144 145 123 145 107C145 94.2 134.8 84 122 84Z"
          fill="#F28538"
          stroke="#1C1B18"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <circle
          cx="122"
          cy="107"
          r="13"
          fill="#FFFDF7"
          stroke="#1C1B18"
          strokeWidth="2"
        />
        <path
          d="M122 99V109"
          stroke="#1C1B18"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="122" cy="114.5" r="2" fill="#1C1B18" />
      </g>

      {/* PIN 3 (Top-right): ILLNESS (Crimson with medical cross) — compact size */}
      <g transform="translate(166, 74) scale(0.76) translate(-164, -74)">
        <ellipse cx="164" cy="112" rx="10" ry="3" fill="#1C1B18" fillOpacity="0.12" />
        <path
          d="M164 52C151.8 52 142 61.8 142 74C142 89.5 164 110 164 110C164 110 186 89.5 186 74C186 61.8 176.2 52 164 52Z"
          fill="#DC3B2E"
          stroke="#1C1B18"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <circle
          cx="164"
          cy="74"
          r="12.5"
          fill="#FFFDF7"
          stroke="#1C1B18"
          strokeWidth="2"
        />
        <path
          d="M164 67.5V80.5M157.5 74H170.5"
          stroke="#DC3B2E"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
