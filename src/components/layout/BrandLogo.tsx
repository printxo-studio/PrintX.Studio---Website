import React from "react";

interface BrandLogoProps {
  showTagline?: boolean;
  size?: "sm" | "md";
}

export default function BrandLogo({ showTagline = false, size = "md" }: BrandLogoProps) {
  const iconDim = size === "sm" ? "w-8 h-8" : "w-9 h-9";

  return (
    <span className="inline-flex items-center gap-2.5">
      {/* Isometric 3D Ribbon Hexagon Mark (inspired by attached logo) */}
      <svg
        viewBox="0 0 100 108"
        fill="none"
        aria-hidden="true"
        className={`${iconDim} shrink-0`}
      >
        {/* Left crimson ribbon */}
        <polygon points="50,6 14,27 14,75 29,66 29,36 50,24" fill="#E63946" />
        {/* Bottom-right crimson fold */}
        <polygon points="14,75 50,96 86,75 86,52 71,61 71,67 50,79 29,67" fill="#DC143C" />
        <polygon points="50,79 50,96 86,75 71,67" fill="#B81031" />
        {/* Top-right dark/charcoal ribbon */}
        <polygon
          points="50,6 50,51 69,62 86,52 67,41 67,16"
          className="fill-[#343A40] dark:fill-[#E5E5E7] transition-colors duration-300"
        />
        {/* Inner bottom-left charcoal bevel */}
        <polygon
          points="14,75 29,67 50,79 35,87"
          className="fill-[#2B3036] dark:fill-[#A1A1AA] transition-colors duration-300"
        />
        {/* Inner angled bridge */}
        <polygon
          points="50,51 67,41 86,52 69,62"
          className="fill-[#23272C] dark:fill-[#C4C4C9] transition-colors duration-300"
        />
      </svg>

      <div className="leading-none">
        <span className="text-base sm:text-lg font-bold tracking-tight text-[var(--ink)] flex items-baseline gap-1">
          <span>PRINTX</span>
          <span className="text-[var(--accent)] text-xs sm:text-sm font-extrabold">STUDIO</span>
        </span>
        {showTagline && (
          <span className="text-[11px] text-[var(--ink-muted)] hidden sm:block mt-0.5">
            3D print &amp; studio store
          </span>
        )}
      </div>
    </span>
  );
}
