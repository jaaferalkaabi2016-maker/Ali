import { useState, useEffect, useMemo } from "react";
import { MINIGAMES, PLAYER_COLORS } from "@/lib/constants";
import { addCoins } from "@/lib/store";
import TankBattle from "./minigames/TankBattle";
import CarRace from "./minigames/CarRace";
import SwordFight from "./minigames/SwordFight";
import TugOfWar from "./minigames/TugOfWar";
import DodgeRun from "./minigames/DodgeRun";
import Archery from "./minigames/Archery";
import HotBomb from "./minigames/HotBomb";
import CoinRush from "./minigames/CoinRush";
import { Home } from "lucide-react";

const GAMES = { tank: TankBattle, race: CarRace, sword: SwordFight, tug: TugOfWar, runner: DodgeRun, archery: Archery, bomb: HotBomb, coins: CoinRush };

function shuffle(a) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

export default function GameHub({ config, onExit }) {
  const [scores, setScores] = useState([0, 0, 0, 0]);
  const [teamScores, setTeamScores] = useState([0, 0]);
  const [round, setRound] = useState(0);
  const [stage, setStage] = useState("intro"); // intro | play | ad | result | final
  const [lastResult, setLastResult] = useState(null);

  const rotation = useMemo(() => {
    const pool = config.selectedGames.length ? config.selectedGames : MINIGAMES.map(g => g.id);
    const out = []; let bag = shuffle(pool);
    for (let i = 0; i < config.rounds; i++) {
      if (!bag.length) bag = shuffle(pool);
      out.push(bag.pop());
    }
    return out;
  }, [config]);

  const currentId = rotation[round];
  const meta = MINIGAMES.find(g => g.id === currentId);
  const GameComp = GAMES[currentId];

  const handleFinish = (result) => {
    const ns = scores.map((s, i) => s + (result.points?.[i] || 0));
    setScores(ns);
    if (config.teamMode) {
      const a = (result.points?.[0] || 0) + (result.points?.[1] || 0);
      const b = (result.points?.[2] || 0) + (result.points?.[3] || 0);
      setTeamScores([teamScores[0] + a, teamScores[1] + b]);
    }
    setLastResult(result);
    setStage("result");
  };

  const nextRound = () => {
    if (round + 1 >= config.rounds) setStage("final");
    else {
      setRound(round + 1);
      setStage("ad");  // show ad interstitial
    }
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "100vh", overflow: "hidden" }} data-testid="game-hub">
      {stage === "intro" && meta && <Intro meta={meta} round={round + 1} total={config.rounds} onReady={() => setStage("play")} />}
      {stage === "play" && GameComp && (
        <GameComp
          playerCount={4}
          humanCount={config.humanCount}
          teamMode={config.teamMode}
          onFinish={handleFinish}
        />
      )}
      {stage === "ad" && <AdInterstitial onDone={() => setStage("intro")} />}
      {stage === "result" && (
        <RoundResult result={lastResult} scores={scores} teamScores={teamScores} teamMode={config.teamMode} onNext={nextRound} />
      )}
      {stage === "final" && <Final scores={scores} teamScores={teamScores} teamMode={config.teamMode} onExit={onExit} />}

      <button data-testid="exit-btn" onClick={onExit}
        style={{
          position: "absolute", top: 12, right: 12, zIndex: 300,
          background: "#fff", border: "3px solid #1f1f2e", borderRadius: 999,
          padding: "8px 12px", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontWeight: 700,
        }}>
        <Home size={18} /> خروج
      </button>
    </div>
  );
}

function Intro({ meta, round, total, onReady }) {
  const [c, setC] = useState(3);
  useEffect(() => {
    if (c <= 0) { onReady(); return; }
    const t = setTimeout(() => setC(x => x - 1), 900);
    return () => clearTimeout(t);
  }, [c, onReady]);
  return (
    <div className="sp-screen-center" style={{ background: meta.color }} data-testid="intro">
      <div style={{ color: "#fff", fontSize: 18, opacity: .9 }}>الجولة {round} / {total}</div>
      <div style={{ fontSize: 90 }}>{meta.icon}</div>
      <h2 className="sp-title" style={{ color: "#fff", fontSize: 64, margin: 0 }}>{meta.name}</h2>
      <div className="sp-countdown sp-pop" key={c} style={{ marginTop: 20 }}>{c > 0 ? c : "GO!"}</div>
    </div>
  );
}

function AdInterstitial({ onDone }) {
  const [left, setLeft] = useState(4);
  const [canSkip, setCanSkip] = useState(false);
  useEffect(() => {
    if (left <= 0) { setCanSkip(true); return; }
    const t = setTimeout(() => setLeft(x => x - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <div className="sp-screen-center" style={{ background: "#0d0d20" }} data-testid="ad-interstitial">
      <div style={{
        width: 360, height: 220, background: "linear-gradient(135deg,#ff4b5c,#ffd23f)",
        border: "6px solid #fff", borderRadius: 20, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", boxShadow: "0 0 60px #ffd23f88",
      }}>
        <div style={{ fontFamily: "Bungee", color: "#fff", fontSize: 38, textShadow: "0 3px 0 #000" }}>AD</div>
        <div style={{ color: "#fff", marginTop: 4, fontSize: 16, opacity: .95 }}>شكراً لدعمك للعبة</div>
      </div>
      {canSkip ? (
        <button className="sp-btn success" data-testid="ad-skip" onClick={onDone} style={{ marginTop: 24 }}>
          تخطي الإعلان ▶
        </button>
      ) : (
        <div style={{ color: "#fff", marginTop: 20, fontSize: 18 }}>يمكن التخطي بعد {left}s</div>
      )}
    </div>
  );
}

function RoundResult({ result, scores, teamScores, teamMode, onNext }) {
  useEffect(() => {
    const t = setTimeout(onNext, 3200);
    return () => clearTimeout(t);
  }, [onNext]);
  const coinsEarned = Math.max(5, result.points?.[0] ? result.points[0] * 20 : 10);
  useEffect(() => { addCoins(coinsEarned); }, [coinsEarned]);
  const ranked = Array.from({ length: 4 }, (_, i) => ({ i, pts: result.points?.[i] || 0 }))
    .sort((a, b) => b.pts - a.pts);
  return (
    <div className="sp-screen-center" style={{ background: "rgba(13,13,32,.85)" }} data-testid="round-result">
      <div className="sp-card" style={{ minWidth: 420 }}>
        <h2 className="sp-title" style={{ textAlign: "center", fontSize: 32, color: "#ff8c42", margin: 0 }}>انتهت الجولة!</h2>
        <div style={{ textAlign: "center", margin: "6px 0 14px", color: "#8d6e63" }}>🪙 +{coinsEarned} عملة</div>
        {ranked.map((r, idx) => {
          const p = PLAYER_COLORS[r.i];
          return (
            <div key={r.i} style={{
              display: "flex", alignItems: "center", gap: 12, padding: 10,
              marginBottom: 6, background: "#fff", borderRadius: 12, border: "3px solid #1f1f2e",
            }}>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{idx === 0 ? "🏆" : `#${idx + 1}`}</div>
              <div style={{ width: 26, height: 26, background: p.hex, borderRadius: "50%", border: "3px solid #1f1f2e", boxShadow: `0 0 10px ${p.hex}` }} />
              <div style={{ flex: 1, fontWeight: 700 }}>P{r.i + 1} {r.i > 0 && "(BOT)"}</div>
              <div style={{ fontWeight: 800, color: p.hex }}>+{r.pts}</div>
              <div className="sp-small">= {scores[r.i] + 0}</div>
            </div>
          );
        })}
        {teamMode && (
          <div style={{ marginTop: 10, display: "flex", gap: 10 }}>
            <div style={{ flex: 1, background: "#ff2d55", color: "#fff", padding: 10, borderRadius: 12, textAlign: "center", border: "3px solid #1f1f2e", fontWeight: 700 }}>
              🔴 {teamScores[0]}
            </div>
            <div style={{ flex: 1, background: "#1e90ff", color: "#fff", padding: 10, borderRadius: 12, textAlign: "center", border: "3px solid #1f1f2e", fontWeight: 700 }}>
              🔵 {teamScores[1]}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Final({ scores, teamScores, teamMode, onExit }) {
  useEffect(() => { addCoins(50); }, []);
  let txt;
  if (teamMode) {
    txt = teamScores[0] === teamScores[1] ? "تعادل!" :
      teamScores[0] > teamScores[1] ? "الفريق الأحمر فاز! 🔴" : "الفريق الأزرق فاز! 🔵";
  } else {
    const mx = Math.max(...scores);
    const w = scores.map((s, i) => ({ s, i })).filter(x => x.s === mx);
    txt = w.length > 1 ? "تعادل!" : `اللاعب ${w[0].i + 1} فاز! 🏆`;
  }
  return (
    <div className="sp-screen-center" style={{ background: "linear-gradient(180deg,#ff8c42,#ff2d55)" }} data-testid="final-screen">
      <div className="sp-card" style={{ minWidth: 440, textAlign: "center" }}>
        <h1 className="sp-title" style={{ fontSize: 48, color: "#ff8c42", margin: 0 }}>النتيجة النهائية</h1>
        <div style={{ fontSize: 26, fontWeight: 800, marginTop: 10 }}>{txt}</div>
        <div style={{ color: "#8d6e63", marginTop: 4 }}>🪙 +50 مكافأة إنهاء البطولة</div>
        <div style={{ marginTop: 18 }}>
          {scores.map((s, i) => ({ i, s })).sort((a, b) => b.s - a.s).map((r, idx) => {
            const p = PLAYER_COLORS[r.i];
            return (
              <div key={r.i} style={{
                display: "flex", alignItems: "center", gap: 12, padding: 10,
                marginBottom: 6, background: idx === 0 ? "#ffd23f" : "#fff",
                borderRadius: 14, border: "3px solid #1f1f2e",
              }}>
                <div style={{ fontSize: 26 }}>{idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : "🏅"}</div>
                <div style={{ width: 28, height: 28, background: p.hex, borderRadius: "50%", border: "3px solid #1f1f2e", boxShadow: `0 0 10px ${p.hex}` }} />
                <div style={{ flex: 1, textAlign: "left", fontWeight: 700 }}>P{r.i + 1} {r.i > 0 ? "(BOT)" : "(أنت)"}</div>
                <div style={{ fontSize: 22, fontWeight: 800 }}>{r.s}</div>
              </div>
            );
          })}
        </div>
        <button className="sp-btn success" data-testid="final-back" onClick={onExit} style={{ marginTop: 16, width: "100%" }}>
          <Home size={18} style={{ verticalAlign: "middle", marginRight: 4 }} /> القائمة الرئيسية
        </button>
      </div>
    </div>
  );
}
