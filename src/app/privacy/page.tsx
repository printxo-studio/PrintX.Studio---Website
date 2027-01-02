import React from "react";

export const metadata = {
  title: "Privacy Policy",
  description: "Privacy policy and CAD data protection at Layers 3D.",
};

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div>
        <p className="text-xs font-medium text-[var(--ink-muted)]">Legal</p>
        <h1 className="text-2xl sm:text-4xl font-bold text-[var(--ink)]">Privacy policy</h1>
        <p className="text-xs text-[var(--ink-muted)] mt-1">Last updated: September 2026</p>
      </div>

      <div className="app-card p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-[var(--ink-muted)]">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-[var(--ink)]">
            CAD &amp; geometric file confidentiality
          </h2>
          <p>
            Your proprietary CAD files, 3D meshes, and technical specifications are handled with non-disclosure agreement (NDA) level confidentiality. We do not use client models for marketing without express written consent.
          </p>
        </section>

        <section className="space-y-2 pt-4 border-t border-[var(--border-subtle)]">
          <h2 className="text-base font-bold text-[var(--ink)]">
            Payment &amp; billing security
          </h2>
          <p>
            All payment card data is processed via Stripe using bank-level 256-bit encryption. Layers<sup className="text-[0.7em] font-bold ml-0.5">3D</sup> does not store raw credit/debit card numbers on its servers.
          </p>
        </section>
      </div>
    </div>
  );
}
