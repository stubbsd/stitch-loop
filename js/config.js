export const TITLE = "Stitch Loop";
export const APP_VERSION = "v15";
export const TRACK_CAP = 5;
export const RACK_CAP = 5;
export const LAP_SEC = 7;
export const FIRE_PER_SEC = 10;
export const STITCH_FLY_SEC = 0.12;
export const MIN_SPACING_RATIO = 0.08;
export const SAVE_KEY = "stitch-loop-v2";
export const HANDMADE_COUNT = 30;
export const LINKED_FROM = 8;   // 1-based level number
export const MYSTERY_FROM = 15; // 1-based level number

export const COLORS = {
  coral:   { id: "coral",   hex: "#FF3D6E", light: "#FF8AA8", dark: "#C41948", fabric: "#4A1424" },
  cream:   { id: "cream",   hex: "#F4F1EA", light: "#FFFFFF", dark: "#C8C0B0", fabric: "#3A3428" },
  mint:    { id: "mint",    hex: "#3DFF9A", light: "#8AFFC0", dark: "#10B85E", fabric: "#0E4A30" },
  peach:   { id: "peach",   hex: "#FFB088", light: "#FFD0B4", dark: "#D47850", fabric: "#4A2C20" },
  gold:    { id: "gold",    hex: "#FFC107", light: "#FFE08A", dark: "#C49200", fabric: "#4A3A10" },
  violet:  { id: "violet",  hex: "#B44AFF", light: "#D49CFF", dark: "#7A20C4", fabric: "#2A1048" },
  sky:     { id: "sky",     hex: "#3DB8FF", light: "#8AD4FF", dark: "#1480C4", fabric: "#0A3048" },
  rust:    { id: "rust",    hex: "#8B3E10", light: "#C47838", dark: "#5A2808", fabric: "#2A1408" },
  // Wider master palette for endless icons (campaign pictures still use the eight above).
  ink:     { id: "ink",     hex: "#2E2A38", light: "#5A5470", dark: "#16121F", fabric: "#12101A" },
  white:   { id: "white",   hex: "#FFFFFF", light: "#FFFFFF", dark: "#D0D0D4", fabric: "#3A3A40" },
  ash:     { id: "ash",     hex: "#8B90A0", light: "#C4C8D4", dark: "#555A68", fabric: "#2A2C34" },
  navy:    { id: "navy",    hex: "#3A5BD9", light: "#7A94FF", dark: "#1E3290", fabric: "#101848" },
  teal:    { id: "teal",    hex: "#10C4B4", light: "#7AEEE4", dark: "#0A7A70", fabric: "#0A3A38" },
  orange:  { id: "orange",  hex: "#FF7A18", light: "#FFB06A", dark: "#C45008", fabric: "#4A2408" },
  crimson: { id: "crimson", hex: "#E10F2E", light: "#FF6A7A", dark: "#9A0A1C", fabric: "#4A0810" },
  pink:    { id: "pink",    hex: "#FF5AD5", light: "#FFA8EC", dark: "#C02098", fabric: "#4A1040" },
  forest:  { id: "forest",  hex: "#1A8A3C", light: "#4ED06A", dark: "#0C5A24", fabric: "#0A2A14" },
  lemon:   { id: "lemon",   hex: "#F5E030", light: "#FFF28A", dark: "#C4A80C", fabric: "#3A3408" },
};

export const COLOR_ORDER = [
  "coral", "cream", "mint", "peach", "gold", "violet", "sky", "rust",
  "ink", "white", "ash", "navy", "teal", "orange", "crimson", "pink", "forest", "lemon",
];

export function sizeBand(count) {
  const n = Number(count) || 0;
  if (n >= 60) return 4;
  if (n >= 30) return 3;
  if (n >= 15) return 2;
  return 1;
}

export function bobbinRadius(count) {
  return [17, 21, 25, 29][sizeBand(count) - 1];
}

let _id = 1;
export function nextId() {
  return _id++;
}
export function setIdSeed(n) {
  _id = n;
}

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function columnCountFor(levelIndex) {
  const n = levelIndex + 1;
  if (n <= 7) return 3;
  if (n <= 19) return 4;
  return 5;
}

/** Target stacked depth of each supply column. Early levels are 3–4 deep;
 *  later ones grow to 6–8 so the puzzle is choosing which stack to send from. */
export function depthTargetFor(levelIndex) {
  const n = levelIndex + 1;
  if (n <= 2) return { min: 3, max: 4 };
  if (n <= 7) return { min: 3, max: 4 };
  if (n <= 14) return { min: 4, max: 5 };
  if (n <= 19) return { min: 5, max: 6 };
  if (n <= 29) return { min: 6, max: 7 };
  if (n <= 50) return { min: 6, max: 8 };
  return { min: 7, max: 9 };
}

export function packBobbin(b) {
  if (!b) return null;
  const out = { id: b.id, color: b.color, count: b.count };
  if (b.linkId) out.linkId = b.linkId;
  if (b.mystery) out.mystery = true;
  if (b.revealed) out.revealed = true;
  return out;
}

export function isRevealed(b) {
  return !b || !b.mystery || !!b.revealed;
}

export function displayColor(b) {
  if (!b) return null;
  return isRevealed(b) ? b.color : null;
}

export function displayCount(b) {
  if (!b) return "";
  return isRevealed(b) ? String(b.count) : "?";
}
