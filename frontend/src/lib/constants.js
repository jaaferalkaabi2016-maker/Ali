export const PLAYER_COLORS = [
  { id: 0, name: "Red",    hex: "#ff4b5c", var: "--sp-p1", emoji: "🟥" },
  { id: 1, name: "Blue",   hex: "#4aa8ff", var: "--sp-p2", emoji: "🟦" },
  { id: 2, name: "Yellow", hex: "#ffd23f", var: "--sp-p3", emoji: "🟨" },
  { id: 3, name: "Green",  hex: "#3ddc84", var: "--sp-p4", emoji: "🟩" },
];

// Keyboard maps per player seat (0-3)
export const KEYMAPS = [
  { up: "KeyW", down: "KeyS", left: "KeyA", right: "KeyD", action: "Space" },
  { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", action: "Enter" },
  { up: "KeyI", down: "KeyK", left: "KeyJ", right: "KeyL", action: "KeyU" },
  { up: "Numpad8", down: "Numpad5", left: "Numpad4", right: "Numpad6", action: "Numpad0" },
];

// Label to show players their controls
export const KEYLABELS = [
  "W A S D + SPACE",
  "ARROWS + ENTER",
  "I J K L + U",
  "NUMPAD 8/4/5/6 + 0",
];

export const MINIGAMES = [
  { id: "tank",    name: "Tank Battle",  color: "#6b8e23", desc: "دبّر دبابتك واقضِ على الخصوم" },
  { id: "race",    name: "Car Race",     color: "#1e88e5", desc: "سباق سيارات! أول من يصل يفوز" },
  { id: "sword",   name: "Sword Fight",  color: "#8e24aa", desc: "اضرب خصومك بالسيف" },
  { id: "tug",     name: "Tug of War",   color: "#d84315", desc: "اضغط بسرعة! اسحب الحبل" },
  { id: "runner",  name: "Dodge Run",    color: "#00897b", desc: "تجنب العوائق، آخر الواقفين يفوز" },
  { id: "archery", name: "Archery",      color: "#7b1fa2", desc: "صوّب على الأهداف" },
  { id: "bomb",    name: "Hot Bomb",     color: "#ef6c00", desc: "مرّر القنبلة قبل أن تنفجر" },
  { id: "coins",   name: "Coin Rush",    color: "#fdd835", desc: "اجمع أكبر عدد من العملات" },
];

// Derive a lighter version for team outline
export function lighten(hex, amt = 30) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + amt, g = ((n >> 8) & 0xff) + amt, b = (n & 0xff) + amt;
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
