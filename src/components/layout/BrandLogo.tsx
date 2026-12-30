import React from "react";

interface BrandLogoProps {
  showTagline?: boolean;
  size?: "sm" | "md";
}

export default function BrandLogo({ size = "md" }: BrandLogoProps) {
  const imgHeight = size === "sm" ? "h-9" : "h-10 sm:h-11";

  return (
    <span className="inline-flex items-center">
      <img
        src="/logo.png?v=4"
        alt="LAYERS 3D"
        className={`${imgHeight} w-auto max-w-[160px] object-contain block`}
      />
    </span>
  );
}
