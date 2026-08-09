import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("size-7 shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sb-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1B2838" />
          <stop offset="100%" stopColor="#0B0F19" />
        </linearGradient>
        <linearGradient id="sb-body" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#66C0F4" />
          <stop offset="100%" stopColor="#2A7EB8" />
        </linearGradient>
        <linearGradient id="sb-visor" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0F1826" />
          <stop offset="100%" stopColor="#060A12" />
        </linearGradient>
        <radialGradient id="sb-glow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#66C0F4" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#66C0F4" stopOpacity="0" />
        </radialGradient>
        <clipPath id="sb-clip">
          <rect width="512" height="512" rx="112" />
        </clipPath>
      </defs>

      <rect width="512" height="512" rx="112" fill="url(#sb-bg)" />
      <g clipPath="url(#sb-clip)">
        <circle cx="256" cy="220" r="240" fill="url(#sb-glow)" />

        <g transform="translate(256 268) scale(1.42) translate(-256 -268)">
          <circle cx="140" cy="230" r="18" fill="#66C0F4" />
          <circle cx="372" cy="230" r="18" fill="#66C0F4" />

          <rect
            x="132"
            y="108"
            width="248"
            height="214"
            rx="64"
            fill="url(#sb-body)"
          />
          <rect
            x="132"
            y="108"
            width="248"
            height="214"
            rx="64"
            fill="none"
            stroke="#0B0F19"
            strokeWidth="6"
            opacity="0.15"
          />

          <rect
            x="168"
            y="162"
            width="176"
            height="98"
            rx="36"
            fill="url(#sb-visor)"
          />

          <circle cx="222" cy="210" r="17" fill="#66C0F4" />
          <circle cx="290" cy="210" r="17" fill="#66C0F4" />

          <path
            d="M 218 232 Q 256 254 294 232"
            stroke="#66C0F4"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />

          <ellipse
            cx="170"
            cy="246"
            rx="14"
            ry="9"
            fill="#A0DBFF"
            opacity="0.55"
          />
          <ellipse
            cx="342"
            cy="246"
            rx="14"
            ry="9"
            fill="#A0DBFF"
            opacity="0.55"
          />

          <g transform="translate(168 318)">
            <rect
              x="0"
              y="0"
              width="176"
              height="74"
              rx="28"
              fill="#0F1826"
              stroke="#060A12"
              strokeWidth="4"
            />
            <rect x="28" y="28" width="34" height="12" rx="3" fill="#66C0F4" />
            <rect x="39" y="16" width="12" height="34" rx="3" fill="#66C0F4" />
            <circle cx="128" cy="24" r="8" fill="#A0DBFF" />
            <circle cx="146" cy="36" r="8" fill="#66C0F4" />
            <circle cx="128" cy="48" r="8" fill="#2A7EB8" />
            <circle cx="110" cy="36" r="8" fill="#8FD3FF" />
          </g>

          <g transform="translate(352 288)">
            <circle cx="34" cy="34" r="38" fill="#FFFFFF" />
            <path
              d="M24 26c0-9 6-14.5 14.5-14.5S53 17 53 25c0 5.5-2.8 9.5-7.8 12.5-3.4 2-5 3.8-5 7v1.8"
              stroke="#1B2838"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="40.2" cy="54" r="3.6" fill="#1B2838" />
          </g>
        </g>
      </g>
    </svg>
  );
}
