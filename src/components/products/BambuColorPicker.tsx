"use client";

import React, { useMemo, useState } from "react";
import { Check, Palette } from "lucide-react";
import {
  BAMBU_FILAMENT_COLORS,
  BAMBU_FILAMENT_LINES,
  BambuColorSwatch,
  BambuFilamentLine,
  formatBambuColorLabel,
} from "@/lib/bambu-colors";

export type ColorStockEntry = {
  status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  remainingGrams?: number;
};

interface BambuColorPickerProps {
  selectedLabel: string;
  onSelect: (label: string, swatch: BambuColorSwatch) => void;
  colorStock?: Record<string, ColorStockEntry>;
}

export default function BambuColorPicker({
  selectedLabel,
  onSelect,
  colorStock,
}: BambuColorPickerProps) {
  const [activeLine, setActiveLine] = useState<BambuFilamentLine | "ALL">("PLA Basic");

  const visibleSwatches = useMemo(() => {
    if (activeLine === "ALL") return BAMBU_FILAMENT_COLORS;
    return BAMBU_FILAMENT_COLORS.filter((c) => c.line === activeLine);
  }, [activeLine]);

  return (
    <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--ink)] inline-flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>Custom Bambu Lab colour</span>
        </span>
        <span className="text-[var(--ink-muted)] truncate max-w-[60%] text-right">
          {selectedLabel}
        </span>
      </div>

      {/* Filament Line Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {([...BAMBU_FILAMENT_LINES, "ALL"] as const).map((line) => (
          <button
            key={line}
            type="button"
            onClick={() => setActiveLine(line)}
            className={`min-h-[34px] px-3 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors shrink-0 ${
              activeLine === line
                ? "bg-[var(--ink)] text-[var(--bg-surface)]"
                : "bg-[var(--bg-canvas)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            {line === "ALL" ? "All Bambu" : line}
          </button>
        ))}
      </div>

      {/* Official Bambu Lab Swatch Chart */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
        {visibleSwatches.map((swatch) => {
          const fullLabel = formatBambuColorLabel(swatch);
          const stockInfo = colorStock?.[swatch.code];
          const isOut = stockInfo?.status === "OUT_OF_STOCK";
          const isLow = stockInfo?.status === "LOW_STOCK";
          const isSelected =
            selectedLabel === fullLabel ||
            selectedLabel.toLowerCase().includes(`(${swatch.code.toLowerCase()})`);
          const isLight =
            swatch.hex.toUpperCase() === "#FFFFFF" ||
            swatch.hex.toUpperCase() === "#F7E6DE" ||
            swatch.hex.toUpperCase() === "#F0F1F0" ||
            swatch.hex.toUpperCase() === "#F0EFE3";

          return (
            <button
              key={`${swatch.line}-${swatch.code}`}
              type="button"
              disabled={isOut}
              onClick={() => onSelect(fullLabel, swatch)}
              className={`min-h-[46px] px-2.5 py-1.5 rounded-[14px] text-left border flex items-center gap-2 transition-all ${
                isOut
                  ? "border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[var(--ink-muted)] opacity-55 cursor-not-allowed"
                  : isSelected
                  ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--ink)] ring-1 ring-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink)] hover:border-[var(--border-strong)]"
              }`}
              title={`${swatch.name} (${swatch.line} • ${swatch.code})${isOut ? " — Out of stock" : isLow ? " — Low stock" : ""}`}
            >
              <span
                className={`w-4 h-4 rounded-full shrink-0 border ${
                  isLight ? "border-black/25" : "border-black/15"
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-[11.5px] font-semibold truncate leading-tight">
                  {swatch.name}
                </span>
                <span className="block text-[10px] text-[var(--ink-muted)] truncate leading-tight">
                  {isOut ? (
                    <span className="text-[#B42318] font-semibold">Out of stock</span>
                  ) : isLow ? (
                    <span className="text-amber-600 font-semibold">{swatch.code} • Low stock</span>
                  ) : (
                    swatch.code
                  )}
                </span>
              </span>
              {isSelected && !isOut && (
                <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
