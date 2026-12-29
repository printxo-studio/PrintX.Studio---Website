"use client";

/*
 * From Uiverse.io by eslam-hany - https://uiverse.io/eslam-hany/nasty-zebra-54
 * MIT License, Copyright (c) eslam-hany (Eslam Hany)
 */

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Briefcase,
  Home as HomeIcon,
  Gamepad2,
  Sparkles,
  Wrench,
  Layers,
} from "lucide-react";

const CATEGORY_ICONS: Record<
  string,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  "desk-and-office": Briefcase,
  "home-and-decor": HomeIcon,
  "gaming-and-cosplay": Gamepad2,
  "miniatures-and-art": Sparkles,
  "engineering-and-parts": Wrench,
};

interface CategoryZebraCardProps {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  itemCount?: number;
  loadingCount?: boolean;
  className?: string;
}

export default function CategoryZebraCard({
  name,
  slug,
  image,
  itemCount,
  loadingCount = false,
  className = "",
}: CategoryZebraCardProps) {
  const [broken, setBroken] = useState(false);
  const FallbackIcon = CATEGORY_ICONS[slug] || Layers;
  const showFallback = !image || broken;

  return (
    <Link
      href={`/products?category=${slug}`}
      data-hover={`Explore ${name}`}
      className={`uiverse-zebra-card aspect-[3/4] w-full ${className}`}
    >
      {/* Base Card Content (top-left placement keeps clear of top-right ::before and bottom-left ::after corners) */}
      <div className="relative w-full h-full flex flex-col justify-start">
        <div className="absolute inset-0 bg-[var(--bg-subtle)]">
          {showFallback ? (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#2B3036] via-[#171617] to-[#3a1620]">
              <FallbackIcon className="w-12 h-12 text-white/40" strokeWidth={1.5} />
            </div>
          ) : (
            <Image
              src={image!}
              alt={name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
              className="object-cover"
              onError={() => setBroken(true)}
            />
          )}
        </div>

        <div className="absolute inset-0 bg-gradient-to-b from-[#171617]/85 via-[#171617]/25 to-transparent" />

        <div className="relative z-10 p-4 pr-12 space-y-1.5">
          {typeof itemCount === "number" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-medium text-white">
              <Layers className="w-3 h-3 text-[var(--accent)]" />
              {loadingCount ? "Loading..." : `${itemCount} ${itemCount === 1 ? "item" : "items"}`}
            </span>
          )}
          <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
            {name}
          </h3>
        </div>
      </div>
    </Link>
  );
}
