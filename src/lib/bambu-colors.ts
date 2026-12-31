export type BambuFilamentLine = "PLA Basic" | "PLA Matte" | "PETG Matte" | "PETG HF" | "TPU 95A";

export interface BambuColorSwatch {
  code: string;
  name: string;
  line: BambuFilamentLine;
  hex: string;
}

export const BAMBU_FILAMENT_COLORS: BambuColorSwatch[] = [
  // Bambu Lab PLA Basic
  { code: "10100", name: "Jade White", line: "PLA Basic", hex: "#FFFFFF" },
  { code: "10101", name: "Black", line: "PLA Basic", hex: "#000000" },
  { code: "10102", name: "Silver", line: "PLA Basic", hex: "#A6A9AA" },
  { code: "10103", name: "Gray", line: "PLA Basic", hex: "#8E9089" },
  { code: "10104", name: "Light Gray", line: "PLA Basic", hex: "#D1D3D5" },
  { code: "10105", name: "Dark Gray", line: "PLA Basic", hex: "#545454" },
  { code: "10200", name: "Red", line: "PLA Basic", hex: "#C12E1F" },
  { code: "10201", name: "Beige", line: "PLA Basic", hex: "#F7E6DE" },
  { code: "10202", name: "Magenta", line: "PLA Basic", hex: "#EC008C" },
  { code: "10203", name: "Pink", line: "PLA Basic", hex: "#F55A74" },
  { code: "10204", name: "Hot Pink", line: "PLA Basic", hex: "#F5547C" },
  { code: "10205", name: "Maroon Red", line: "PLA Basic", hex: "#9D2235" },
  { code: "10300", name: "Orange", line: "PLA Basic", hex: "#FF6A13" },
  { code: "10301", name: "Pumpkin Orange", line: "PLA Basic", hex: "#FF9016" },
  { code: "10400", name: "Yellow", line: "PLA Basic", hex: "#F4EE2A" },
  { code: "10401", name: "Gold", line: "PLA Basic", hex: "#E4BD68" },
  { code: "10402", name: "Sunflower Yellow", line: "PLA Basic", hex: "#FEC600" },
  { code: "10501", name: "Bambu Green", line: "PLA Basic", hex: "#00AE42" },
  { code: "10502", name: "Mistletoe Green", line: "PLA Basic", hex: "#3F8E43" },
  { code: "10503", name: "Bright Green", line: "PLA Basic", hex: "#BECF00" },
  { code: "10601", name: "Blue", line: "PLA Basic", hex: "#0A2989" },
  { code: "10602", name: "Blue Gray", line: "PLA Basic", hex: "#5B6579" },
  { code: "10603", name: "Cyan", line: "PLA Basic", hex: "#0086D6" },
  { code: "10604", name: "Cobalt Blue", line: "PLA Basic", hex: "#0056B8" },
  { code: "10605", name: "Turquoise", line: "PLA Basic", hex: "#00B1B7" },
  { code: "10700", name: "Purple", line: "PLA Basic", hex: "#5E43B7" },
  { code: "10701", name: "Indigo Purple", line: "PLA Basic", hex: "#482960" },
  { code: "10800", name: "Brown", line: "PLA Basic", hex: "#9D432C" },
  { code: "10801", name: "Bronze", line: "PLA Basic", hex: "#847D48" },
  { code: "10802", name: "Cocoa Brown", line: "PLA Basic", hex: "#6F5034" },

  // Bambu Lab PLA Matte
  { code: "11100", name: "Ivory White", line: "PLA Matte", hex: "#FFFFFF" },
  { code: "11101", name: "Charcoal", line: "PLA Matte", hex: "#000000" },
  { code: "11102", name: "Ash Gray", line: "PLA Matte", hex: "#9B9EA0" },
  { code: "11103", name: "Bone White", line: "PLA Matte", hex: "#CBC6B8" },
  { code: "11104", name: "Nardo Gray", line: "PLA Matte", hex: "#757575" },
  { code: "11200", name: "Scarlet Red", line: "PLA Matte", hex: "#DE4343" },
  { code: "11201", name: "Sakura Pink", line: "PLA Matte", hex: "#E8AFCF" },
  { code: "11202", name: "Dark Red", line: "PLA Matte", hex: "#BB3D43" },
  { code: "11203", name: "Terracotta", line: "PLA Matte", hex: "#B15533" },
  { code: "11204", name: "Plum", line: "PLA Matte", hex: "#950051" },
  { code: "11300", name: "Mandarin Orange", line: "PLA Matte", hex: "#F99963" },
  { code: "11400", name: "Lemon Yellow", line: "PLA Matte", hex: "#F7D959" },
  { code: "11401", name: "Desert Tan", line: "PLA Matte", hex: "#E8DBB7" },
  { code: "11500", name: "Grass Green", line: "PLA Matte", hex: "#61C680" },
  { code: "11501", name: "Dark Green", line: "PLA Matte", hex: "#68724D" },
  { code: "11502", name: "Apple Green", line: "PLA Matte", hex: "#C2E189" },
  { code: "11600", name: "Ice Blue", line: "PLA Matte", hex: "#A3D8E1" },
  { code: "11601", name: "Sky Blue", line: "PLA Matte", hex: "#56B7E6" },
  { code: "11602", name: "Marine Blue", line: "PLA Matte", hex: "#0078BF" },
  { code: "11603", name: "Dark Blue", line: "PLA Matte", hex: "#042F56" },
  { code: "11700", name: "Lilac Purple", line: "PLA Matte", hex: "#AE96D4" },
  { code: "11800", name: "Latte Brown", line: "PLA Matte", hex: "#D3B7A7" },
  { code: "11801", name: "Caramel", line: "PLA Matte", hex: "#AE835B" },
  { code: "11802", name: "Dark Brown", line: "PLA Matte", hex: "#7D6556" },
  { code: "11803", name: "Dark Chocolate", line: "PLA Matte", hex: "#4D3324" },

  // Bambu Lab PETG Matte
  { code: "35100", name: "White", line: "PETG Matte", hex: "#FFFFFF" },
  { code: "35101", name: "Black", line: "PETG Matte", hex: "#000000" },
  { code: "35102", name: "Gray", line: "PETG Matte", hex: "#7F7E83" },
  { code: "35500", name: "Lime", line: "PETG Matte", hex: "#C0DF16" },
  { code: "35501", name: "Avocado Green", line: "PETG Matte", hex: "#BCE194" },
  { code: "35600", name: "Baby Blue", line: "PETG Matte", hex: "#B9D9EB" },
  { code: "35700", name: "Pink", line: "PETG Matte", hex: "#FABBCB" },
  { code: "35702", name: "Violet", line: "PETG Matte", hex: "#A7A4E0" },

  // Bambu Lab PETG HF
  { code: "PETG-HF-WHT", name: "White", line: "PETG HF", hex: "#F0F1F0" },
  { code: "PETG-HF-GRY", name: "Gray", line: "PETG HF", hex: "#A3A6A6" },
  { code: "PETG-HF-BLK", name: "Black", line: "PETG HF", hex: "#3D3E3F" },

  // Bambu Lab TPU 95A
  { code: "TPU-95A-WHT", name: "White", line: "TPU 95A", hex: "#F0EFE3" },
  { code: "TPU-95A-BLK", name: "Black", line: "TPU 95A", hex: "#051010" },
];

export const BAMBU_FILAMENT_LINES: BambuFilamentLine[] = [
  "PLA Basic",
  "PLA Matte",
  "PETG Matte",
  "PETG HF",
  "TPU 95A",
];

export type ProductColorMode = "SINGLE" | "MULTICOLOUR" | "CUSTOM";

export interface ProductColorConfig {
  mode: ProductColorMode;
  singleColorName?: string;
  singleColorHex?: string;
  multicolourLabel?: string;
  multicolourHexes?: string[];
}

export function formatBambuColorLabel(swatch: BambuColorSwatch): string {
  return `${swatch.name} — Bambu ${swatch.line} (${swatch.code})`;
}

export function findBambuColorByName(nameOrLabel?: string | null): BambuColorSwatch | undefined {
  if (!nameOrLabel) return undefined;
  const normalized = nameOrLabel.toLowerCase();
  return BAMBU_FILAMENT_COLORS.find((swatch) => {
    const label = formatBambuColorLabel(swatch).toLowerCase();
    return (
      label === normalized ||
      swatch.name.toLowerCase() === normalized ||
      swatch.code.toLowerCase() === normalized ||
      normalized.includes(`(${swatch.code.toLowerCase()})`)
    );
  });
}

export function normalizeProductColorConfig(
  specifications: any,
  colorOptions: any
): ProductColorConfig {
  const raw =
    specifications && typeof specifications === "object"
      ? specifications.colorConfig
      : null;

  if (raw && (raw.mode === "SINGLE" || raw.mode === "MULTICOLOUR" || raw.mode === "CUSTOM")) {
    return {
      mode: raw.mode,
      singleColorName: raw.singleColorName || undefined,
      singleColorHex: raw.singleColorHex || undefined,
      multicolourLabel: raw.multicolourLabel || "Multicolour",
      multicolourHexes: Array.isArray(raw.multicolourHexes) ? raw.multicolourHexes : undefined,
    };
  }

  const opts = Array.isArray(colorOptions)
    ? colorOptions.map((c) => String(c).trim()).filter(Boolean)
    : [];

  if (opts.length === 1) {
    const val = opts[0];
    if (val.toLowerCase().includes("multicolour") || val.toLowerCase().includes("multicolor")) {
      return { mode: "MULTICOLOUR", multicolourLabel: val };
    }
    const matched = findBambuColorByName(val);
    return {
      mode: "SINGLE",
      singleColorName: val,
      singleColorHex: matched?.hex || "#171617",
    };
  }

  return { mode: "CUSTOM" };
}
