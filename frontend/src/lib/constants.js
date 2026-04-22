export const PLAYER_COLORS = [
  { id: 0, name: "Red",    hex: "#ff2d55" },
  { id: 1, name: "Blue",   hex: "#1e90ff" },
  { id: 2, name: "Yellow", hex: "#ffd60a" },
  { id: 3, name: "Green",  hex: "#32d74b" },
];

export const KEYMAPS = [
  { up: "KeyW", down: "KeyS", left: "KeyA", right: "KeyD", action: "Space" },
  { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", action: "Enter" },
  { up: "KeyI", down: "KeyK", left: "KeyJ", right: "KeyL", action: "KeyU" },
  { up: "Numpad8", down: "Numpad5", left: "Numpad4", right: "Numpad6", action: "Numpad0" },
];

export const KEYLABELS = [
  "W A S D + SPACE",
  "ARROWS + ENTER",
  "I J K L + U",
  "NUMPAD + 0",
];

export const MINIGAMES = [
  { id: "tank",    name: "Tank Battle",  color: "#6b8e23", icon: "🛡️" },
  { id: "race",    name: "Car Race",     color: "#1e88e5", icon: "🏎️" },
  { id: "sword",   name: "Sword Fight",  color: "#8e24aa", icon: "⚔️" },
  { id: "tug",     name: "Tug of War",   color: "#d84315", icon: "🪢" },
  { id: "runner",  name: "Dodge Run",    color: "#00897b", icon: "🏃" },
  { id: "archery", name: "Archery",      color: "#7b1fa2", icon: "🏹" },
  { id: "bomb",    name: "Hot Bomb",     color: "#ef6c00", icon: "💣" },
  { id: "coins",   name: "Coin Rush",    color: "#fdd835", icon: "💰" },
];

export const CUPS = [
  { id: "random",   name: "Random",       desc: "5 ألعاب عشوائية",   icon: "❓", rounds: 5, color: "#b24592" },
  { id: "champ",    name: "Championship", desc: "8 ألعاب، بطولة كاملة", icon: "🏆", rounds: 8, color: "#f2994a" },
  { id: "duo",      name: "2x2 Team",     desc: "فرق 2 ضد 2",       icon: "⚔️", rounds: 6, color: "#ef476f", requiresPlayers: 4, teamMode: true },
  { id: "tank",     name: "Tank Battle",  desc: "كل الجولات دبابات", icon: "🛡️", rounds: 5, color: "#ffd166", onlyGame: "tank" },
];
