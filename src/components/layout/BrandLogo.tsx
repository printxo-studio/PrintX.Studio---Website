import React from "react";

interface BrandLogoProps {
  showTagline?: boolean;
  size?: "sm" | "md";
  animate3D?: boolean;
}

export function BrandText({
  className = "",
  animate3D = false,
}: {
  className?: string;
  animate3D?: boolean;
}) {
  return (
    <span className={className}>
      Layers
      <sup
        className={`text-[0.68em] font-black text-[var(--accent)] ml-0.5 align-super ${
          animate3D ? "brand-3d-bumpy" : ""
        }`}
      >
        3D
      </sup>
    </span>
  );
}

export default function BrandLogo({ size = "md", animate3D = false }: BrandLogoProps) {
  const iconSize = size === "sm" ? "w-7 h-7" : "w-8 h-8 sm:w-9 sm:h-9";
  const textSize = size === "sm" ? "text-base" : "text-lg sm:text-xl";

  return (
    <span className="inline-flex items-center gap-2 shrink-0 select-none">
      <img
        src="/logo-icon.png?v=4"
        alt="Layers 3D logo"
        className={`${iconSize} object-contain block shrink-0`}
      />
      <span className={`${textSize} font-extrabold tracking-tight text-[var(--ink)] leading-none`}>
        Layers
        <sup
          className={`text-[0.62em] font-black text-[var(--accent)] ml-0.5 align-super ${
            animate3D ? "brand-3d-bumpy" : ""
          }`}
        >
          3D
        </sup>
      </span>
    </span>
  );
}
