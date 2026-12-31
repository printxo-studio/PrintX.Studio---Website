"use client";

import React, { useEffect, useState } from "react";

interface SocialMediaDockProps {
  orientation?: "vertical" | "horizontal";
  className?: string;
}

interface SocialUrls {
  whatsappUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  amazonUrl: string;
}

export default function SocialMediaDock({
  orientation = "vertical",
  className = "",
}: SocialMediaDockProps) {
  const [urls, setUrls] = useState<SocialUrls>({
    whatsappUrl: process.env.NEXT_PUBLIC_WHATSAPP_URL || "https://www.whatsapp.com",
    instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com",
    facebookUrl: process.env.NEXT_PUBLIC_FACEBOOK_URL || "https://www.facebook.com",
    amazonUrl: process.env.NEXT_PUBLIC_AMAZON_URL || "https://www.amazon.in",
  });

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const s = d?.settings;
        if (!s) return;
        setUrls((prev) => ({
          whatsappUrl: s.whatsappUrl?.trim() || prev.whatsappUrl,
          instagramUrl: s.instagramUrl?.trim() || prev.instagramUrl,
          facebookUrl: s.facebookUrl?.trim() || prev.facebookUrl,
          amazonUrl: s.amazonUrl?.trim() || prev.amazonUrl,
        }));
      })
      .catch(() => {});
  }, []);

  const isVertical = orientation === "vertical";

  const items = [
    {
      key: "whatsapp",
      href: urls.whatsappUrl,
      label: "WhatsApp",
      title: "Chat on WhatsApp",
      src: "/images/social/whatsapp.png",
    },
    {
      key: "instagram",
      href: urls.instagramUrl,
      label: "Instagram",
      title: "Follow on Instagram",
      src: "/images/social/instagram.png",
    },
    {
      key: "facebook",
      href: urls.facebookUrl,
      label: "Facebook",
      title: "Follow on Facebook",
      src: "/images/social/facebook.png",
    },
    {
      key: "amazon",
      href: urls.amazonUrl,
      label: "Amazon",
      title: "Shop on Amazon",
      src: "/images/social/amazon.png",
    },
  ];

  return (
    <div
      aria-label="Social media and store links"
      className={`uiverse-social-dock ${isVertical ? "flex-col" : "flex-row"} ${className}`}
    >
      {items.map((item) => (
        <a
          key={item.key}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.label}
          title={item.title}
          className="uiverse-social-btn"
        >
          <img
            src={item.src}
            alt={item.label}
            className="w-full h-full object-contain block select-none"
          />
        </a>
      ))}
    </div>
  );
}
