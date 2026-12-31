// Mask the firmware itself uses for "all LTE bands" (js/config/cpe/MC889/config.js).
export const ALL_LTE_MASK = "0xA3E2AB0908DF";

// Bands listed in the firmware's own Network Debug page.
export const ALL_NR_BANDS = [
  1, 2, 3, 5, 7, 8, 12, 13, 14, 18, 20, 25, 26, 28, 29, 38, 40, 41, 48, 66, 71, 75, 76, 77, 78, 79,
];

export const COMMON_LTE_BANDS = [1, 3, 7, 8, 20, 28, 32, 38, 40, 42];
export const COMMON_NR_BANDS = [1, 3, 7, 28, 38, 40, 75, 77, 78];

/** "b1 + 3,n7" -> [1, 3, 7]; null when something is not a band number. */
export function parseBandList(text, max) {
  const parts = String(text).split(/[+,\s]+/).filter(Boolean);
  const bands = parts.map((p) => (/^[bn]?\d+$/i.test(p) ? Number(p.replace(/\D/g, "")) : NaN));
  if (!bands.length || bands.some((b) => !(b >= 1 && b <= max))) return null;
  return [...new Set(bands)].sort((a, b) => a - b);
}

/** Bit n-1 set = band n. The router wants 12 hex digits, so bands 1 to 48. */
export function encodeLteMask(bands) {
  const mask = bands.reduce((m, b) => m | (1n << BigInt(b - 1)), 0n);
  return `0x${mask.toString(16).padStart(12, "0")}`;
}

function toBigInt(mask) {
  const hex = String(mask || "").trim().replace(/^0x/i, "");
  return /^[0-9a-f]+$/i.test(hex) ? BigInt(`0x${hex}`) : 0n;
}

export function decodeLteMask(mask) {
  const value = toBigInt(mask);
  const bands = [];
  for (let b = 1; b <= 64; b++) if ((value >> BigInt(b - 1)) & 1n) bands.push(b);
  return bands;
}

/** After an unlock the field holds the full mask, which is not a restriction. */
export function isLteLocked(mask) {
  const all = toBigInt(ALL_LTE_MASK);
  const value = toBigInt(mask);
  return value !== 0n && (value & all) !== all;
}

export function decodeNrBands(list) {
  return String(list || "").split(",").map((b) => parseInt(b.replace(/\D/g, ""), 10)).filter((b) => b > 0);
}

export function isNrLocked(list) {
  const bands = decodeNrBands(list);
  return bands.length > 0 && !ALL_NR_BANDS.every((b) => bands.includes(b));
}

// Default subcarrier spacing: 30 kHz on TDD mid-bands, 15 kHz on FDD.
const TDD_NR_BANDS = [38, 40, 41, 48, 77, 78, 79];
export const defaultScs = (band) => (TDD_NR_BANDS.includes(Number(band)) ? 30 : 15);
