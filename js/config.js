export const TITLE = "Stitch Loop";
export const COLS_GRID = 5;
export const ROWS_GRID = 3;
export const GRID_SIZE = 15;
export const TRACK_CAP = 5;
export const QUEUE_CAP = 5;
export const SPAWN_COST = 500;
export const SPAWN_COUNT = 10;
export const START_COINS = 2500;
export const GIFT_COOLDOWN_MS = 60000;
export const LAP_SEC = 7;
export const FIRE_PER_SEC = 10;
export const STITCH_FLY_SEC = 0.055;
export const IDLE_LAPS_RETURN = 2;
export const MIN_SPACING_RATIO = 0.08; // close convoy spacing; also a diameter-based floor is applied
export const SAVE_KEY = "stitch-loop-v1";
export const HANDMADE_COUNT = 30;

export const COLORS = {
  coral:  { id: "coral",  hex: "#FF3D6E", light: "#FF8AA8", dark: "#C41948", fabric: "#4A1424" },
  cream:  { id: "cream",  hex: "#F4F1EA", light: "#FFFFFF", dark: "#C8C0B0", fabric: "#3A3428" },
  mint:   { id: "mint",   hex: "#3DFF9A", light: "#8AFFC0", dark: "#10B85E", fabric: "#0E4A30" },
  peach:  { id: "peach",  hex: "#FFB088", light: "#FFD0B4", dark: "#D47850", fabric: "#4A2C20" },
  gold:   { id: "gold",   hex: "#FFC107", light: "#FFE08A", dark: "#C49200", fabric: "#4A3A10" },
  violet: { id: "violet", hex: "#B44AFF", light: "#D49CFF", dark: "#7A20C4", fabric: "#2A1048" },
  sky:    { id: "sky",    hex: "#3DB8FF", light: "#8AD4FF", dark: "#1480C4", fabric: "#0A3048" },
  rust:   { id: "rust",   hex: "#8B3E10", light: "#C47838", dark: "#5A2808", fabric: "#2A1408" },
};

export const COLOR_ORDER = ["coral", "cream", "mint", "peach", "gold", "violet", "sky", "rust"];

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
