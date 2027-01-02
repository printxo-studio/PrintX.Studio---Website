import React from "react";

export const metadata = {
  title: "Terms & Conditions",
  description: "Terms and conditions of Layers 3D printing services.",
};

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div>
        <p className="text-xs font-medium text-[var(--ink-muted)]">Legal</p>
        <h1 className="text-2xl sm:text-4xl font-bold text-[var(--ink)]">Terms of service</h1>
        <p className="text-xs text-[var(--ink-muted)] mt-1">Last revised: September 2026</p>
      </div>

      <div className="app-card p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-[var(--ink-muted)]">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-[var(--ink)]">
            1. Additive manufacturing tolerances
          </h2>
          <p>
            Layers<sup className="text-[0.7em] font-bold ml-0.5">3D</sup> operates precision FDM and SLA/Resin printers. Standard manufacturing tolerances are ±0.15mm for engineering filaments and ±0.05mm for 8K resin. For interference fit or snap-together assemblies, we advise referencing our published design tolerance guidelines.
          </p>
        </section>

        <section className="space-y-2 pt-4 border-t border-[var(--border-subtle)]">
          <h2 className="text-base font-bold text-[var(--ink)]">
            2. Intellectual property &amp; CAD files
          </h2>
          <p>
            Customers retain 100% full ownership and intellectual property rights to CAD files (STL, OBJ, 3MF, STEP) submitted to our custom printing portal. Files are stored within encrypted partitions solely for manufacturing and quality assurance, and are never shared or sold.
          </p>
        </section>

        <section className="space-y-2 pt-4 border-t border-[var(--border-subtle)]">
          <h2 className="text-base font-bold text-[var(--ink)]">
            3. Order cancellations &amp; strictly no returns / replacements
          </h2>
          <p>
            Every 3D print produced at Layers<sup className="text-[0.7em] font-bold ml-0.5">3D</sup> is manufactured on demand to your selected material, dimensions, and filament colour. Accordingly, we maintain a strict <strong>no return and no replacement policy</strong> across all ready-to-order and custom 3D prints once production begins.
          </p>
          <p>
            Customers may cancel an eligible order directly from their <strong>My Account &rarr; Orders</strong> dashboard <strong>only before printing has started</strong> on our print farm. Once a print job enters production or slicing execution, cancellations are permanently locked.
          </p>
        </section>
      </div>
    </div>
  );
}
