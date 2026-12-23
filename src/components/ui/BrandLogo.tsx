import { useId } from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  tone?: "light" | "dark";
  showSubtitle?: boolean;
  className?: string;
}

const SIZE_CONFIG = {
  sm: {
    gap: "gap-2.5",
    icon: "h-7 w-7",
    wordmark: "text-[1.4rem]",
    subtitle: "text-[0.68rem] mt-0.5",
  },
  md: {
    gap: "gap-3",
    icon: "h-9 w-9",
    wordmark: "text-[1.62rem]",
    subtitle: "text-[0.72rem] mt-0.5",
  },
  lg: {
    gap: "gap-4",
    icon: "h-14 w-14",
    wordmark: "text-[clamp(2.2rem,4vw,3.1rem)]",
    subtitle: "text-[0.82rem] mt-1",
  },
} as const;

export function BrandLogo({
  size = "md",
  tone = "dark",
  showSubtitle = false,
  className = "",
}: BrandLogoProps) {
  const clipId = `vandu-arch-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const sizeStyles = SIZE_CONFIG[size];

  const isLight = tone === "light";
  const inkColor = isLight ? "#F2F1EC" : "#141918";
  const accentColor = isLight ? "#A7CEC2" : "#2D6A5B";
  const secondaryPeakColor = isLight ? "rgba(167, 206, 194, 0.45)" : "rgba(45, 106, 91, 0.36)";
  const sunColor = isLight ? "#DEC99E" : "#B99A63";
  const ribbonColor = isLight ? "#F2F1EC" : "#141918";
  const frameColor = isLight ? "rgba(242, 241, 236, 0.85)" : "rgba(20, 25, 24, 0.82)";

  const textClass = isLight ? "text-[#F2F1EC]" : "text-[#141918]";
  const subtitleClass = isLight ? "text-[#E6E2D8]/75" : "text-[#525E5B]";

  return (
    <span className={`inline-flex items-center ${sizeStyles.gap} ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${sizeStyles.icon} shrink-0`}
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M6.5 33.5V19C6.5 11.268 12.544 5 20 5C27.456 5 33.5 11.268 33.5 19V33.5Z" />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          {/* Dawn sun tucked behind karst silhouettes */}
          <circle cx="24.2" cy="14.2" r="2.65" fill={sunColor} />

          {/* Distant karst peak (right) */}
          <path
            d="M17 28C19.2 22.8 21.8 18.6 24.4 17.6C26.7 16.7 28.8 19.6 31.8 24.2L34.5 28.8V34H17V28Z"
            fill={secondaryPeakColor}
          />

          {/* Primary karst massif (left-center) */}
          <path
            d="M5.5 29.2L9.4 22.4C11.6 18.6 13.7 15.8 16.1 15.9C18.5 16 20.6 19.6 24.2 25.4L26.5 29.2V34H5.5V29.2Z"
            fill={accentColor}
          />

          {/* Subtle ridge highlight echoing misty light */}
          <path
            d="M16.1 16.3C14.8 17.2 13.3 19.5 12 22.2"
            stroke={inkColor}
            strokeOpacity="0.45"
            strokeWidth="0.95"
            strokeLinecap="round"
          />

          {/* Negative-space water/cloud veil behind ribbon */}
          <path
            d="M5 26.8H35V35H5V26.8Z"
            fill={isLight ? "#0F1C1A" : "#F2F1EC"}
            fillOpacity="0.88"
          />

          {/* Drifting cloud & river ribbon */}
          <path
            d="M9.5 27.6C13.2 25.5 16.8 25.5 20 27.3C23.2 29.1 26.8 29.1 30.5 27.1"
            stroke={ribbonColor}
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <path
            d="M12.2 30.6C15.2 29.3 17.8 29.3 20.2 30.5C22.6 31.7 25.2 31.7 27.8 30.5"
            stroke={accentColor}
            strokeWidth="1.15"
            strokeLinecap="round"
          />
        </g>

        {/* Architectural arch / seal frame */}
        <path
          d="M6.5 33.5V19C6.5 11.268 12.544 5 20 5C27.456 5 33.5 11.268 33.5 19V33.5H6.5Z"
          stroke={frameColor}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-medium leading-none tracking-[0.04em] ${sizeStyles.wordmark} ${textClass}`}
        >
          Vân Du
        </span>
        {showSubtitle ? (
          <span
            className={`font-sans font-normal leading-tight tracking-[0.04em] ${sizeStyles.subtitle} ${subtitleClass}`}
          >
            Du hành chậm
          </span>
        ) : null}
      </span>
    </span>
  );
}
