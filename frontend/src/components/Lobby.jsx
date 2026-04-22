import { useState } from "react";
import { PLAYER_COLORS, KEYLABELS, MINIGAMES } from "@/lib/constants";
import { Gamepad2, Users, Swords, Trophy, ChevronRight } from "lucide-react";

export default function Lobby({ onStart }) {
  const [step, setStep] = useState(0); // 0 = title, 1 = setup
  const [playerCount, setPlayerCount] = useState(2);
  const [teamMode, setTeamMode] = useState(false);
  const [rounds, setRounds] = useState(5);
  const [selectedGames, setSelectedGames] = useState(MINIGAMES.map(g => g.id));

  const toggleGame = (id) => {
    setSelectedGames(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const canStart = selectedGames.length > 0 && (!teamMode || playerCount === 4);

  const handleStart = () => {
    onStart({
      playerCount,
      teamMode: teamMode && playerCount === 4,
      rounds: Math.min(rounds, selectedGames.length * 3),
      selectedGames: selectedGames.length ? selectedGames : MINIGAMES.map(g => g.id),
    });
  };

  if (step === 0) return <TitleScreen onPlay={() => setStep(1)} />;

  return (
    <div className="sp-screen-center" data-testid="lobby-setup">
      <BackgroundClouds />

      <h1 className="sp-title" style={{ fontSize: 48, color: "#fff", marginBottom: 20 }}>
        إعداد المباراة
      </h1>

      <div className="sp-card" style={{ maxWidth: 720, width: "100%", marginBottom: 20 }}>
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <Users size={22} />
            <strong style={{ fontSize: 20 }}>عدد اللاعبين</strong>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                data-testid={`player-count-${n}`}
                onClick={() => { setPlayerCount(n); if (n !== 4) setTeamMode(false); }}
                className="sp-btn"
                style={{
                  background: playerCount === n ? "var(--sp-p3)" : "#fff",
                  minWidth: 90,
                }}
              >
                {n} لاعبين
              </button>
            ))}
          </div>
        </div>

        {playerCount === 4 && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <Swords size={22} />
              <strong style={{ fontSize: 20 }}>وضع الفرق (2 ضد 2)</strong>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                data-testid="mode-ffa"
                onClick={() => setTeamMode(false)}
                className="sp-btn"
                style={{ background: !teamMode ? "var(--sp-p3)" : "#fff" }}
              >
                الكل ضد الكل
              </button>
              <button
                data-testid="mode-team"
                onClick={() => setTeamMode(true)}
                className="sp-btn"
                style={{ background: teamMode ? "var(--sp-p3)" : "#fff" }}
              >
                فرق 2 ضد 2
              </button>
            </div>
            {teamMode && (
              <div className="sp-small" style={{ marginTop: 8 }}>
                الفريق الأحمر: اللاعب 1 + 2 &nbsp;|&nbsp; الفريق الأزرق: اللاعب 3 + 4
              </div>
            )}
          </div>
        )}

        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <Trophy size={22} />
            <strong style={{ fontSize: 20 }}>عدد الجولات: {rounds}</strong>
          </div>
          <input
            type="range" min={3} max={15} value={rounds}
            onChange={(e) => setRounds(Number(e.target.value))}
            style={{ width: "100%" }}
            data-testid="rounds-slider"
          />
        </div>

        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <Gamepad2 size={22} />
            <strong style={{ fontSize: 20 }}>الألعاب المصغرة ({selectedGames.length}/{MINIGAMES.length})</strong>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 10 }}>
            {MINIGAMES.map((g) => {
              const on = selectedGames.includes(g.id);
              return (
                <button
                  key={g.id}
                  data-testid={`game-toggle-${g.id}`}
                  onClick={() => toggleGame(g.id)}
                  className="sp-btn"
                  style={{
                    background: on ? g.color : "#eee",
                    color: on ? "#fff" : "#555",
                    fontSize: 14,
                    padding: "10px 14px",
                    boxShadow: on ? "0 4px 0 #1f1f2e" : "0 2px 0 #999",
                    opacity: on ? 1 : .6,
                  }}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="sp-card" style={{ maxWidth: 720, width: "100%", marginBottom: 20, padding: 16 }}>
        <strong style={{ fontSize: 16, display: "block", marginBottom: 8 }}>اختر شخصيتك (كيبورد)</strong>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${playerCount},1fr)`, gap: 10 }}>
          {PLAYER_COLORS.slice(0, playerCount).map((p, i) => (
            <div key={p.id} style={{
              background: p.hex, borderRadius: 16, padding: 10, border: "3px solid #1f1f2e",
              color: i === 2 ? "#1f1f2e" : "#fff", textAlign: "center", fontWeight: 700,
            }}>
              <div style={{ fontSize: 14 }}>اللاعب {i + 1}</div>
              <div className="sp-small" style={{ color: "inherit", opacity: .9 }}>{KEYLABELS[i]}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 12 }}>
        <button className="sp-btn" data-testid="back-btn" onClick={() => setStep(0)}>رجوع</button>
        <button
          className="sp-btn success"
          data-testid="start-btn"
          disabled={!canStart}
          onClick={handleStart}
          style={{ opacity: canStart ? 1 : .5 }}
        >
          ابدأ اللعب <ChevronRight style={{ verticalAlign: "middle" }} />
        </button>
      </div>
    </div>
  );
}

function TitleScreen({ onPlay }) {
  return (
    <div className="sp-screen-center" data-testid="title-screen">
      <BackgroundClouds />
      <div style={{ textAlign: "center", zIndex: 1 }}>
        <div className="sp-bob">
          <StickPreview />
        </div>
        <h1 className="sp-title" style={{ fontSize: 88, color: "#fff", marginTop: -10 }}>
          STICK PARTY
        </h1>
        <p style={{ color: "#fff", fontSize: 22, fontWeight: 600, marginTop: -10, textShadow: "0 2px 0 #000" }}>
          ألعاب حفلات لـ 2-4 لاعبين على نفس الجهاز
        </p>
        <div style={{ marginTop: 40, display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
          <button className="sp-btn primary" data-testid="play-btn" onClick={onPlay} style={{ fontSize: 26, padding: "18px 40px" }}>
            العب الآن
          </button>
        </div>
        <div style={{ marginTop: 40, color: "#fff", fontSize: 14, opacity: .85 }}>
          🎮 لوحة مفاتيح &nbsp;·&nbsp; 📱 لمس &nbsp;·&nbsp; 🏆 8 ألعاب مصغرة
        </div>
      </div>
    </div>
  );
}

function StickPreview() {
  return (
    <svg width="180" height="220" viewBox="0 0 180 220">
      {PLAYER_COLORS.map((p, i) => (
        <g key={p.id} transform={`translate(${20 + i * 40}, ${20 + (i % 2) * 10})`}>
          <ellipse cx="20" cy="160" rx="14" ry="4" fill="rgba(0,0,0,.25)" />
          <line x1="14" y1="140" x2="14" y2="155" stroke="#1f1f2e" strokeWidth="3" strokeLinecap="round" />
          <line x1="26" y1="140" x2="26" y2="155" stroke="#1f1f2e" strokeWidth="3" strokeLinecap="round" />
          <rect x="12" y="120" width="16" height="22" fill={p.hex} stroke="#1f1f2e" strokeWidth="3" rx="4" />
          <line x1="12" y1="125" x2="4" y2="138" stroke="#1f1f2e" strokeWidth="3" strokeLinecap="round" />
          <line x1="28" y1="125" x2="36" y2="138" stroke="#1f1f2e" strokeWidth="3" strokeLinecap="round" />
          <circle cx="20" cy="110" r="10" fill="#fff" stroke="#1f1f2e" strokeWidth="3" />
          <circle cx="16" cy="109" r="1.5" fill="#1f1f2e" />
          <circle cx="24" cy="109" r="1.5" fill="#1f1f2e" />
          <path d="M16,114 Q20,117 24,114" stroke="#1f1f2e" strokeWidth="1.5" fill="none" />
        </g>
      ))}
    </svg>
  );
}

function BackgroundClouds() {
  return (
    <>
      <div className="sp-cloud" style={{ width: 150, height: 60, top: "8%", left: "5%" }} />
      <div className="sp-cloud" style={{ width: 200, height: 80, top: "18%", right: "8%" }} />
      <div className="sp-cloud" style={{ width: 120, height: 50, bottom: "15%", left: "12%" }} />
      <div className="sp-cloud" style={{ width: 160, height: 65, bottom: "8%", right: "15%" }} />
    </>
  );
}
