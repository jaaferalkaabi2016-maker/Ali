import { useState } from "react";
import { CATALOG, loadStore, buy, equip, addCoins } from "@/lib/store";
import { PLAYER_COLORS } from "@/lib/constants";
import { ChevronLeft, Coins as CoinsIcon, Plus } from "lucide-react";
import { drawCarSkin, drawTankSkin } from "@/lib/draw";

const TABS = [
  { id: "cars",   label: "🚗 سيارات" },
  { id: "tanks",  label: "🛡️ دبابات" },
  { id: "trails", label: "✨ آثار" },
];

export default function Shop({ onExit }) {
  const [tab, setTab] = useState("cars");
  const [store, setStore] = useState(loadStore());
  const items = CATALOG[tab];

  const onBuy = (id) => {
    const s = buy(tab, id); if (s) setStore(s);
  };
  const onEquip = (id) => {
    const s = equip(tab, id); if (s) setStore(s);
  };
  const owned = tab === "cars" ? store.ownedCars : tab === "tanks" ? store.ownedTanks : store.ownedTrails;
  const equipped = tab === "cars" ? store.equippedCar : tab === "tanks" ? store.equippedTank : store.equippedTrail;

  return (
    <div className="sp-screen-center" style={{ background: "linear-gradient(180deg, #5e35ff, #3d1a99)", paddingTop: 80, paddingBottom: 40 }} data-testid="shop-screen">
      <button onClick={onExit} data-testid="shop-back"
        style={{
          position: "absolute", top: 16, left: 16, width: 56, height: 56, borderRadius: "50%",
          background: "#fff", border: "4px solid #1f1f2e", boxShadow: "0 5px 0 #1f1f2e",
          display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
        }}>
        <ChevronLeft size={28} />
      </button>
      <div style={{
        position: "absolute", top: 16, right: 16, background: "#ffd23f",
        border: "4px solid #1f1f2e", borderRadius: 999, padding: "6px 18px 6px 12px",
        fontWeight: 800, display: "flex", alignItems: "center", gap: 8,
        boxShadow: "0 5px 0 #1f1f2e",
      }} data-testid="shop-coins">
        <CoinsIcon size={22} color="#8d6e63" /> {store.coins}
        <button
          data-testid="add-coins"
          onClick={() => setStore(addCoins(100))}
          style={{ background: "#3ddc84", border: "2px solid #1f1f2e", borderRadius: "50%", width: 28, height: 28, marginLeft: 6, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
          title="مشاهدة إعلان +100"
        >
          <Plus size={16} />
        </button>
      </div>

      <h1 className="sp-title" style={{ color: "#fff", fontSize: 48, marginBottom: 20 }}>المتجر</h1>

      <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
        {TABS.map(t => (
          <button key={t.id} data-testid={`tab-${t.id}`} onClick={() => setTab(t.id)}
            className="sp-btn" style={{ background: tab === t.id ? "#ffd23f" : "#fff", fontSize: 16 }}>
            {t.label}
          </button>
        ))}
      </div>

      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))",
        gap: 16, maxWidth: 1000, width: "100%",
      }}>
        {items.map((it) => {
          const isOwned = owned.includes(it.id);
          const isEquipped = equipped === it.id;
          return (
            <div key={it.id} className="sp-card" style={{
              padding: 14, textAlign: "center",
              border: isEquipped ? "4px solid #ffd23f" : "4px solid #1f1f2e",
              boxShadow: isEquipped ? "0 8px 0 #ffd23f, 0 0 30px #ffd23f66" : "0 8px 0 #1f1f2e",
            }} data-testid={`item-${tab}-${it.id}`}>
              <PreviewBox kind={tab} id={it.id} />
              <div style={{ fontWeight: 800, marginTop: 8, fontSize: 18 }}>{it.name}</div>
              {isOwned ? (
                <button
                  onClick={() => onEquip(it.id)}
                  disabled={isEquipped}
                  data-testid={`equip-${tab}-${it.id}`}
                  className="sp-btn"
                  style={{ marginTop: 8, width: "100%", background: isEquipped ? "#3ddc84" : "#fff", color: isEquipped ? "#fff" : "#1f1f2e", fontSize: 14 }}
                >
                  {isEquipped ? "مجهز ✓" : "تجهيز"}
                </button>
              ) : (
                <button
                  onClick={() => onBuy(it.id)}
                  disabled={store.coins < it.price}
                  data-testid={`buy-${tab}-${it.id}`}
                  className="sp-btn primary"
                  style={{ marginTop: 8, width: "100%", fontSize: 14, opacity: store.coins < it.price ? .5 : 1 }}
                >
                  🪙 {it.price}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="sp-card" style={{ marginTop: 20, padding: 14, maxWidth: 600, width: "100%", textAlign: "center" }}>
        <strong>اللون الشخصي</strong>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 10 }}>
          {PLAYER_COLORS.map((p) => (
            <button key={p.id} data-testid={`color-${p.id}`}
              onClick={() => { const s = loadStore(); s.equippedColor = p.id; localStorage.setItem("stickparty_v1", JSON.stringify(s)); setStore({ ...s }); }}
              style={{
                width: 60, height: 60, borderRadius: "50%", background: p.hex,
                border: store.equippedColor === p.id ? "5px solid #ffd23f" : "4px solid #1f1f2e",
                boxShadow: `0 5px 0 #1f1f2e, 0 0 25px ${p.hex}aa`, cursor: "pointer",
              }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function PreviewBox({ kind, id }) {
  return (
    <div style={{
      background: "#2a1b4e", borderRadius: 12, height: 90,
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <svg width="100" height="70" viewBox="-50 -35 100 70">
        <CanvasItem kind={kind} id={id} />
      </svg>
    </div>
  );
}

function CanvasItem({ kind, id }) {
  // Draw using an offscreen canvas then inject as image is complex; simpler: inline SVG shapes
  if (kind === "cars") {
    const colors = { basic: "#ff2d55", sport: "#1e90ff", monster: "#32d74b", rocket: "#e040fb" };
    const c = colors[id];
    return (
      <>
        <rect x="-18" y="-13" width="5" height="26" fill="#1f1f2e" />
        <rect x="13" y="-13" width="5" height="26" fill="#1f1f2e" />
        <rect x="-16" y="-10" width={id === "rocket" ? 30 : 32} height="20" fill={c} stroke="#1f1f2e" strokeWidth="2" rx="4" />
        <rect x="-2" y="-7" width="10" height="14" fill="#fff" />
      </>
    );
  }
  if (kind === "tanks") {
    const colors = { basic: "#6b8e23", heavy: "#37474f", sniper: "#4caf50", nuke: "#d84315" };
    const c = colors[id];
    return (
      <>
        <rect x="-20" y="-14" width="5" height="28" fill="#1f1f2e" />
        <rect x="15" y="-14" width="5" height="28" fill="#1f1f2e" />
        <rect x="-18" y="-11" width="36" height="22" fill={c} stroke="#1f1f2e" strokeWidth="2" rx="4" />
        <circle cx="0" cy="0" r="8" fill="#263238" stroke="#1f1f2e" strokeWidth="2" />
        <rect x="0" y="-3" width="26" height="6" fill="#37474f" stroke="#1f1f2e" strokeWidth="2" />
      </>
    );
  }
  // trails
  const trail = { none: ["#444"], fire: ["#ff6e00", "#ffc107"], ice: ["#81d4fa", "#e1f5fe"], sparkle: ["#ffeb3b", "#fff9c4"], rainbow: ["#f44336", "#ffeb3b", "#4caf50", "#2196f3", "#9c27b0"] };
  const cols = trail[id] || ["#444"];
  return (
    <>
      <circle cx="25" cy="0" r="8" fill="#fff" />
      {cols.map((col, i) => (
        <circle key={i} cx={20 - i * 8} cy="0" r={6 - i} fill={col} opacity={1 - i * 0.18} />
      ))}
    </>
  );
}
