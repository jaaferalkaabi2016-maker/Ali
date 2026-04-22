import { useState, useEffect } from "react";
import { PLAYER_COLORS, MINIGAMES, CUPS } from "@/lib/constants";
import { loadStore } from "@/lib/store";
import { ChevronLeft, ShoppingBag, Coins as CoinsIcon } from "lucide-react";

export default function Lobby({ screen, setScreen, onStart, cups, games }) {
  const [selectedCup, setSelectedCup] = useState(null);
  const [humanCount, setHumanCount] = useState(1);
  const [pickedGames, setPickedGames] = useState(games.map(g => g.id));

  if (screen === "home") return <Home setScreen={setScreen} />;
  if (screen === "cup") return <CupSelect cups={cups} onPick={(c) => { setSelectedCup(c); setScreen("players"); }} onBack={() => setScreen("home")} />;
  if (screen === "players") return <PlayerCount cup={selectedCup} onPick={(n) => { setHumanCount(n); setScreen("grid"); }} onBack={() => setScreen("cup")} />;
  if (screen === "grid") return (
    <MiniGameGrid
      cup={selectedCup}
      games={games}
      picked={pickedGames}
      setPicked={setPickedGames}
      onStart={() => {
        const chosen = selectedCup.onlyGame ? [selectedCup.onlyGame] : pickedGames;
        onStart({
          humanCount,
          playerCount: 4, // always 4 (AI fills)
          teamMode: !!selectedCup.teamMode,
          rounds: selectedCup.rounds,
          selectedGames: selectedCup.onlyGame ? Array(selectedCup.rounds).fill(selectedCup.onlyGame) : chosen,
          cup: selectedCup,
        });
      }}
      onBack={() => setScreen("players")}
    />
  );
  return null;
}

function Clouds() {
  return (
    <>
      <div className="sp-cloud" style={{ width: 150, height: 60, top: "6%", left: "4%" }} />
      <div className="sp-cloud" style={{ width: 200, height: 80, top: "14%", right: "6%" }} />
      <div className="sp-cloud" style={{ width: 130, height: 55, bottom: "16%", left: "10%" }} />
      <div className="sp-cloud" style={{ width: 170, height: 70, bottom: "10%", right: "12%" }} />
    </>
  );
}

function CoinsBadge() {
  const [c, setC] = useState(loadStore().coins);
  useEffect(() => {
    const iv = setInterval(() => setC(loadStore().coins), 500);
    return () => clearInterval(iv);
  }, []);
  return (
    <div style={{
      position: "absolute", top: 16, right: 16, background: "#ffd23f",
      border: "4px solid #1f1f2e", borderRadius: 999, padding: "6px 18px 6px 12px",
      fontWeight: 800, display: "flex", alignItems: "center", gap: 8,
      boxShadow: "0 5px 0 #1f1f2e",
    }} data-testid="coins-badge">
      <CoinsIcon size={22} color="#8d6e63" /> {c}
    </div>
  );
}

function Home({ setScreen }) {
  return (
    <div className="sp-screen-center" style={{ background: "linear-gradient(135deg, #7c4dff 0%, #b388ff 100%)" }} data-testid="home-screen">
      <CoinsBadge />
      <HomeBg />
      <div style={{ textAlign: "center", zIndex: 2 }}>
        <div className="sp-bob">
          <GlowStickPreview />
        </div>
        <h1 className="sp-title" style={{ fontSize: 92, color: "#fff", marginTop: -8 }}>STICK PARTY</h1>
        <p style={{ color: "#fff", fontSize: 20, fontWeight: 700, marginTop: -4, textShadow: "0 2px 0 #000", opacity: .95 }}>
          حفلات الإثارة — 1 إلى 4 لاعبين بشر + ذكاء صناعي
        </p>
        <div style={{ marginTop: 38, display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
          <button className="sp-btn primary" data-testid="play-btn" onClick={() => setScreen("cup")}
            style={{ fontSize: 26, padding: "18px 40px" }}>
            ▶ العب الآن
          </button>
          <button className="sp-btn info" data-testid="shop-btn" onClick={() => setScreen("shop")}>
            <ShoppingBag size={20} style={{ verticalAlign: "middle", marginRight: 6 }} /> المتجر
          </button>
        </div>
      </div>
    </div>
  );
}

function HomeBg() {
  return (
    <>
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,.04) 0 20px, transparent 20px 40px)",
        pointerEvents: "none",
      }} />
      <Clouds />
    </>
  );
}

function GlowStickPreview() {
  return (
    <svg width="360" height="200" viewBox="0 0 360 200">
      {PLAYER_COLORS.map((p, i) => (
        <g key={p.id} transform={`translate(${40 + i * 80}, 40)`}>
          <defs>
            <radialGradient id={`g${i}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={p.hex} stopOpacity="0.7" />
              <stop offset="100%" stopColor={p.hex} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="30" cy="70" r="60" fill={`url(#g${i})`} />
          <circle cx="30" cy="110" r="12" fill="#000" opacity=".3" />
          <line x1="24" y1="90" x2="24" y2="108" stroke={p.hex} strokeWidth="6" strokeLinecap="round" />
          <line x1="36" y1="90" x2="36" y2="108" stroke={p.hex} strokeWidth="6" strokeLinecap="round" />
          <rect x="18" y="62" width="24" height="28" fill={p.hex} rx="7" />
          <line x1="18" y1="72" x2="8" y2="86" stroke={p.hex} strokeWidth="6" strokeLinecap="round" />
          <line x1="42" y1="72" x2="52" y2="86" stroke={p.hex} strokeWidth="6" strokeLinecap="round" />
          <circle cx="30" cy="48" r="13" fill={p.hex} />
          <ellipse cx="26" cy="46" rx="3" ry="2" fill="#fff" transform="rotate(-15 26 46)" />
          <ellipse cx="34" cy="46" rx="3" ry="2" fill="#fff" transform="rotate(15 34 46)" />
        </g>
      ))}
    </svg>
  );
}

function CupSelect({ cups, onPick, onBack }) {
  return (
    <div className="sp-screen-center" style={{ background: "linear-gradient(180deg, #6a4cff 0%, #a471ff 100%)" }} data-testid="cup-select">
      <BackBtn onClick={onBack} />
      <CoinsBadge />
      <h1 className="sp-title" style={{ color: "#fff", fontSize: 44, marginBottom: 30 }}>SELECT CUP</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 16, maxWidth: 900, width: "100%" }}>
        {cups.map((c) => (
          <button
            key={c.id}
            data-testid={`cup-${c.id}`}
            onClick={() => onPick(c)}
            className="sp-card"
            style={{
              background: `linear-gradient(160deg, ${c.color}, ${c.color}aa)`,
              cursor: "pointer", color: "#fff", textAlign: "center", padding: 20,
              transition: "transform .15s",
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = "translateY(-5px)"}
            onMouseLeave={(e) => e.currentTarget.style.transform = "none"}
          >
            <div style={{ fontSize: 70 }}>{c.icon}</div>
            <div style={{ fontFamily: "Bungee", fontSize: 22, marginTop: 4, textShadow: "0 2px 0 #000" }}>{c.name}</div>
            <div style={{ fontSize: 14, opacity: .9, marginTop: 4 }}>{c.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function PlayerCount({ cup, onPick, onBack }) {
  const options = cup?.requiresPlayers ? [cup.requiresPlayers] : [1, 2, 3, 4];
  return (
    <div className="sp-screen-center" style={{ background: "linear-gradient(180deg, #5e35ff 0%, #9575ff 100%)" }} data-testid="player-count">
      <BackBtn onClick={onBack} />
      <CoinsBadge />
      <h1 className="sp-title" style={{ color: "#fff", fontSize: 44, marginBottom: 8 }}>NUMBER OF PLAYERS</h1>
      <p style={{ color: "#fff", opacity: .9, marginBottom: 30 }}>عدد اللاعبين البشر (الباقي ذكاء صناعي)</p>
      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", justifyContent: "center" }}>
        {options.map((n) => (
          <button key={n} data-testid={`pcount-${n}`} onClick={() => onPick(n)}
            style={{
              width: 130, height: 150, borderRadius: 18,
              background: PLAYER_COLORS[n - 1].hex,
              border: "5px solid #1f1f2e",
              boxShadow: `0 10px 0 #1f1f2e, 0 0 40px ${PLAYER_COLORS[n - 1].hex}88`,
              fontFamily: "Bungee, cursive", fontSize: 48, color: "#fff",
              textShadow: "0 3px 0 #000", cursor: "pointer",
              transform: "perspective(400px) rotateY(-8deg)",
            }}>
            {n}P
          </button>
        ))}
      </div>
    </div>
  );
}

function MiniGameGrid({ cup, games, picked, setPicked, onStart, onBack }) {
  if (cup.onlyGame) {
    // Skip picking, straight to start
    return (
      <div className="sp-screen-center" style={{ background: "linear-gradient(180deg, #5e35ff, #9575ff)" }} data-testid="tank-cup-confirm">
        <BackBtn onClick={onBack} />
        <div className="sp-card" style={{ maxWidth: 500, textAlign: "center" }}>
          <div style={{ fontSize: 70 }}>🛡️</div>
          <h2 className="sp-title" style={{ color: "#ff8c42" }}>Tank Tournament</h2>
          <p>كل الجولات ستكون Tank Battle ({cup.rounds} جولات)</p>
          <button className="sp-btn success" data-testid="start-btn" onClick={onStart} style={{ marginTop: 14 }}>
            ابدأ!
          </button>
        </div>
      </div>
    );
  }
  const toggle = (id) => {
    setPicked(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  return (
    <div className="sp-screen-center" style={{ background: "linear-gradient(180deg, #5e35ff, #9575ff)", paddingTop: 70 }} data-testid="game-grid">
      <BackBtn onClick={onBack} />
      <CoinsBadge />
      <h1 className="sp-title" style={{ color: "#fff", fontSize: 38, marginBottom: 6 }}>SELECT GAMES</h1>
      <p style={{ color: "#fff", marginBottom: 18 }}>{picked.length} / {games.length} مختارة — {cup.rounds} جولات</p>
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))",
        gap: 12, maxWidth: 900, width: "100%",
      }}>
        {games.map((g) => {
          const on = picked.includes(g.id);
          return (
            <button
              key={g.id} data-testid={`game-${g.id}`} onClick={() => toggle(g.id)}
              style={{
                aspectRatio: "1 / 1", borderRadius: 16,
                background: on ? g.color : "#2a1b4e",
                border: "4px solid #1f1f2e",
                boxShadow: on ? `0 6px 0 #1f1f2e, 0 0 30px ${g.color}88` : "0 4px 0 #1f1f2e",
                color: "#fff", fontWeight: 800,
                fontSize: 13, opacity: on ? 1 : .55, cursor: "pointer",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6,
              }}
            >
              <div style={{ fontSize: 40 }}>{g.icon}</div>
              <div>{g.name}</div>
            </button>
          );
        })}
      </div>
      <button
        className="sp-btn success" data-testid="start-btn" disabled={picked.length === 0}
        onClick={onStart}
        style={{ marginTop: 20, fontSize: 24, padding: "16px 40px", opacity: picked.length === 0 ? .4 : 1 }}
      >
        ابدأ البطولة ▶
      </button>
    </div>
  );
}

function BackBtn({ onClick }) {
  return (
    <button
      data-testid="back-btn" onClick={onClick}
      style={{
        position: "absolute", top: 16, left: 16,
        width: 56, height: 56, borderRadius: "50%",
        background: "#fff", border: "4px solid #1f1f2e",
        boxShadow: "0 5px 0 #1f1f2e", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <ChevronLeft size={28} />
    </button>
  );
}
