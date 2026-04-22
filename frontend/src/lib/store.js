// Global game store - coins, inventory, selected skins (localStorage-backed)
const KEY = "stickparty_v1";
const DEFAULT = {
  coins: 500,
  ownedColors: [0, 1, 2, 3],       // all 4 base glow colors free
  ownedCars: ["basic"],
  ownedTanks: ["basic"],
  ownedTrails: ["none"],
  equippedColor: 0,
  equippedCar: "basic",
  equippedTank: "basic",
  equippedTrail: "none",
  lastSpinDate: "",
  dailyMissions: null,
  dailyMissionsDate: "",
};

export const CATALOG = {
  cars:   [
    { id: "basic",   name: "Classic", price: 0 },
    { id: "sport",   name: "Sport",   price: 150 },
    { id: "monster", name: "Monster", price: 300 },
    { id: "rocket",  name: "Rocket",  price: 500 },
  ],
  tanks:  [
    { id: "basic",   name: "Classic", price: 0 },
    { id: "heavy",   name: "Heavy",   price: 200 },
    { id: "sniper",  name: "Sniper",  price: 350 },
    { id: "nuke",    name: "Nuke",    price: 600 },
  ],
  trails: [
    { id: "none",    name: "None",    price: 0 },
    { id: "fire",    name: "Fire",    price: 100 },
    { id: "ice",     name: "Ice",     price: 150 },
    { id: "sparkle", name: "Sparkle", price: 250 },
    { id: "rainbow", name: "Rainbow", price: 400 },
  ],
};

export function loadStore() {
  try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
  catch { return { ...DEFAULT }; }
}
export function saveStore(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
export function addCoins(n) { const s = loadStore(); s.coins += n; saveStore(s); return s; }
export function spend(n)   { const s = loadStore(); if (s.coins < n) return null; s.coins -= n; saveStore(s); return s; }
export function buy(kind, id) {
  const s = loadStore();
  const item = CATALOG[kind].find(x => x.id === id);
  if (!item || s.coins < item.price) return null;
  const key = kind === "cars" ? "ownedCars" : kind === "tanks" ? "ownedTanks" : "ownedTrails";
  if (!s[key].includes(id)) { s[key].push(id); s.coins -= item.price; }
  saveStore(s); return s;
}
export function equip(kind, id) {
  const s = loadStore();
  const key = kind === "cars" ? "equippedCar" : kind === "tanks" ? "equippedTank" : "equippedTrail";
  s[key] = id; saveStore(s); return s;
}
