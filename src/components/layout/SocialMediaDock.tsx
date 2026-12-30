"use client";

/*
 * From Uiverse.io by Itskrish01 - https://uiverse.io/Itskrish01/modern-mouse-31
 * MIT License, Copyright (c) Itskrish01 (itsKrish01)
 */

import React, { useEffect, useState } from "react";

interface SocialMediaDockProps {
  orientation?: "vertical" | "horizontal";
  className?: string;
}

interface SocialUrls {
  whatsappUrl: string;
  instagramUrl: string;
  facebookUrl: string;
}

export default function SocialMediaDock({
  orientation = "vertical",
  className = "",
}: SocialMediaDockProps) {
  const [urls, setUrls] = useState<SocialUrls>({
    whatsappUrl: process.env.NEXT_PUBLIC_WHATSAPP_URL || "https://www.whatsapp.com",
    instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com",
    facebookUrl: process.env.NEXT_PUBLIC_FACEBOOK_URL || "https://www.facebook.com",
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
        }));
      })
      .catch(() => {});
  }, []);

  const isVertical = orientation === "vertical";

  return (
    <div
      aria-label="Social media links"
      className={`uiverse-social-dock ${isVertical ? "flex-col" : "flex-row"} ${className}`}
    >
      {/* WhatsApp */}
      <a
        href={urls.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp"
        title="Chat on WhatsApp"
        className="uiverse-social-btn uiverse-social-whatsapp"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.07c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.02-1.3-4.99-4.35-5.14-4.55-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38.2 0 .4 0 .58.01.19.01.44-.07.69.53.25.6.85 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.3.31-.13.61.17.3.77 1.27 1.66 2.06 1.14 1.02 2.1 1.33 2.4 1.48.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.75.83 2.05.98.3.15.5.22.58.35.08.12.08.72-.16 1.4z" />
        </svg>
      </a>

      {/* Instagram */}
      <a
        href={urls.instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Instagram"
        title="Follow on Instagram"
        className="uiverse-social-btn uiverse-social-instagram"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
        </svg>
      </a>

      {/* Facebook */}
      <a
        href={urls.facebookUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Facebook"
        title="Follow on Facebook"
        className="uiverse-social-btn uiverse-social-facebook"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
          <path d="M13.5 9H16V6h-2.5C11.57 6 10 7.57 10 9.5V11H8v3h2v7h3v-7h2.5l.5-3H13V9.5c0-.28.22-.5.5-.5z" />
        </svg>
      </a>
    </div>
  );
}
