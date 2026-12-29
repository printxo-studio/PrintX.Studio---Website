import React from "react";

interface BrandLogoProps {
  showTagline?: boolean;
  size?: "sm" | "md";
}

export default function BrandLogo({ showTagline = false, size = "md" }: BrandLogoProps) {
  const iconDim = size === "sm" ? "w-8 h-8" : "w-9 h-9";

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        viewBox="0 0 100 108"
        fill="none"
        aria-hidden="true"
        className={`${iconDim} shrink-0`}
      >
        <polygon points="50,6 14,27 14,75 29,66 29,36 50,24" fill="#E63946" />
        <polygon points="14,75 50,96 86,75 86,52 71,61 71,67 50,79 29,67" fill="#DC143C" />
        <polygon points="50,79 50,96 86,75 71,67" fill="#B81031" />
        <polygon points="50,6 50,51 69,62 86,52 67,41 67,16" fill="#343A40" />
        <polygon points="14,75 29,67 50,79 35,87" fill="#2B3036" />
        <polygon points="50,51 67,41 86,52 69,62" fill="#23272C" />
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
