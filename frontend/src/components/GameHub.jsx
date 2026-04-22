import { useState, useEffect, useRef, useMemo } from "react";
import { MINIGAMES, PLAYER_COLORS } from "@/lib/constants";
import TankBattle from "./minigames/TankBattle";
import CarRace from "./minigames/CarRace";
import SwordFight from "./minigames/SwordFight";
import TugOfWar from "./minigames/TugOfWar";
import DodgeRun from "./minigames/DodgeRun";
import Archery from "./minigames/Archery";
import HotBomb from "./minigames/HotBomb";
import CoinRush from "./minigames/CoinRush";
import { Home, RotateCcw } from "lucide-react";

const GAME_COMPONENTS = {
  tank: TankBattle,
  race: CarRace,
  sword: SwordFight,
  tug: TugOfWar,
  runner: DodgeRun,
  archery: Archery,
  bomb: HotBomb,
  coins: CoinRush,
};

// Shuffle an array
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const STAGE = {
  INTRO: "intro",
  PLAY: "play",
  RESULT: "result",
  FINAL: "final",
};

export default function GameHub({ config, onExit }) {
  const [scores, setScores] = useState(Array(config.playerCount).fill(0));
  const [teamScores, setTeamScores] = useState([0, 0]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [stage, setStage] = useState(STAGE.INTRO);
  const [lastResult, setLastResult] = useState(null);

  const rotation = useMemo(() => {
    // Build rotation of `rounds` games from selectedGames
    const pool = config.selectedGames.length ? config.selectedGames : MINIGAMES.map(g => g.id);
    const rounds = [];
    let bag = shuffle(pool);
    for (let i = 0; i < config.rounds; i++) {
      if (bag.length === 0) bag = shuffle(pool);
      rounds.push(bag.pop());
    }
    return rounds;
  }, [config]);

  const currentGameId = rotation[roundIdx];
  const currentGameMeta = MINIGAMES.find(g => g.id === currentGameId);

  // When round finishes
  const handleFinish = (result) => {
    // result: { points: number[] } for each player, or winnerIdx
    const newScores = scores.map((s, i) => s + (result.points?.[i] || 0));
    setScores(newScores);

    if (config.teamMode) {
      // Team 0 = players 0+1, Team 1 = players 2+3
      const team0Gain = (result.points?.[0] || 0) + (result.points?.[1] || 0);
      const team1Gain = (result.points?.[2] || 0) + (result.points?.[3] || 0);
      setTeamScores([teamScores[0] + team0Gain, teamScores[1] + team1Gain]);
    }
    setLastResult(result);
    setStage(STAGE.RESULT);
  };

  const nextRound = () => {
    if (roundIdx + 1 >= config.rounds) {
      setStage(STAGE.FINAL);
    } else {
      setRoundIdx(roundIdx + 1);
      setStage(STAGE.INTRO);
    }
  };

  const GameComponent = GAME_COMPONENTS[currentGameId];

  return (
    <div style={{ position: "relative", width: "100%", height: "100vh", overflow: "hidden" }} data-testid="game-hub">
      {stage === STAGE.INTRO && currentGameMeta && (
        <MinigameIntro
          meta={currentGameMeta}
          round={roundIdx + 1}
          totalRounds={config.rounds}
          onReady={() => setStage(STAGE.PLAY)}
        />
      )}
      {stage === STAGE.PLAY && GameComponent && (
        <GameComponent
          playerCount={config.playerCount}
          teamMode={config.teamMode}
          onFinish={handleFinish}
        />
      )}
      {stage === STAGE.RESULT && (
        <RoundResult
          result={lastResult}
          playerCount={config.playerCount}
          teamMode={config.teamMode}
          scores={scores}
          teamScores={teamScores}
          onNext={nextRound}
        />
      )}
      {stage === STAGE.FINAL && (
        <FinalScreen
          scores={scores}
          teamScores={teamScores}
          playerCount={config.playerCount}
          teamMode={config.teamMode}
          onExit={onExit}
        />
      )}

      {/* Exit button in corner */}
      <button
        data-testid="exit-btn"
        onClick={onExit}
        style={{
          position: "absolute", top: 12, right: 12, zIndex: 200,
          background: "#fff", border: "3px solid #1f1f2e",
          borderRadius: 999, padding: "8px 12px", cursor: "pointer",
          display: "flex", alignItems: "center", gap: 6, fontWeight: 700,
        }}
      >
        <Home size={18} /> خروج
      </button>
    </div>
  );
}

function MinigameIntro({ meta, round, totalRounds, onReady }) {
  const [count, setCount] = useState(3);
  useEffect(() => {
    if (count <= 0) { onReady(); return; }
    const t = setTimeout(() => setCount(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [count, onReady]);

  return (
    <div className="sp-screen-center" style={{ background: meta.color }} data-testid="minigame-intro">
      <div style={{ textAlign: "center" }}>
        <div style={{ color: "#fff", fontSize: 18, opacity: .9, marginBottom: 6 }}>
          الجولة {round} / {totalRounds}
        </div>
        <h2 className="sp-title" style={{ color: "#fff", fontSize: 72, margin: 0 }}>
          {meta.name}
        </h2>
        <p style={{ color: "#fff", fontSize: 20, fontWeight: 600, marginTop: 10 }}>{meta.desc}</p>
        <div className="sp-countdown sp-pop" key={count}>
          {count > 0 ? count : "GO!"}
        </div>
      </div>
    </div>
  );
}

function RoundResult({ result, playerCount, teamMode, scores, teamScores, onNext }) {
  useEffect(() => {
    const t = setTimeout(onNext, 3500);
    return () => clearTimeout(t);
  }, [onNext]);

  const ranked = Array.from({ length: playerCount }, (_, i) => ({ i, pts: result.points?.[i] || 0 }))
    .sort((a, b) => b.pts - a.pts);

  return (
    <div className="sp-screen-center" style={{ background: "rgba(31,31,46,.85)" }} data-testid="round-result">
      <div className="sp-card" style={{ minWidth: 420 }}>
        <h2 className="sp-title" style={{ textAlign: "center", fontSize: 36, color: "#ff8c42", margin: 0 }}>
          انتهت الجولة!
        </h2>
        <div style={{ marginTop: 20 }}>
          {ranked.map((r, idx) => {
            const p = PLAYER_COLORS[r.i];
            return (
              <div key={r.i} style={{
                display: "flex", alignItems: "center", gap: 12, padding: 10,
                marginBottom: 6, background: "#fff", borderRadius: 12, border: "3px solid #1f1f2e",
              }}>
                <div style={{ fontSize: 24, fontWeight: 800 }}>{idx === 0 ? "🏆" : `#${idx + 1}`}</div>
                <div style={{ width: 26, height: 26, background: p.hex, borderRadius: "50%", border: "3px solid #1f1f2e" }} />
                <div style={{ flex: 1, fontWeight: 700 }}>اللاعب {r.i + 1}</div>
                <div style={{ fontWeight: 800, color: p.hex }}>+{r.pts}</div>
                <div className="sp-small">الإجمالي: {scores[r.i]}</div>
              </div>
            );
          })}
        </div>
        {teamMode && (
          <div style={{ marginTop: 14, display: "flex", gap: 10 }}>
            <div style={{ flex: 1, background: "#ff4b5c", color: "#fff", padding: 10, borderRadius: 12, textAlign: "center", border: "3px solid #1f1f2e", fontWeight: 700 }}>
              الفريق الأحمر: {teamScores[0]}
            </div>
            <div style={{ flex: 1, background: "#4aa8ff", color: "#fff", padding: 10, borderRadius: 12, textAlign: "center", border: "3px solid #1f1f2e", fontWeight: 700 }}>
              الفريق الأزرق: {teamScores[1]}
            </div>
          </div>
        )}
        <button className="sp-btn primary" data-testid="next-round-btn" onClick={onNext} style={{ width: "100%", marginTop: 16 }}>
          الجولة التالية
        </button>
      </div>
    </div>
  );
}

function FinalScreen({ scores, teamScores, playerCount, teamMode, onExit }) {
  let winnerText = "";
  if (teamMode) {
    winnerText = teamScores[0] === teamScores[1]
      ? "تعادل!"
      : teamScores[0] > teamScores[1] ? "فاز الفريق الأحمر! 🔴" : "فاز الفريق الأزرق! 🔵";
  } else {
    const max = Math.max(...scores.slice(0, playerCount));
    const winners = scores.slice(0, playerCount).map((s, i) => ({ s, i })).filter(x => x.s === max);
    winnerText = winners.length > 1 ? "تعادل!" : `فاز اللاعب ${winners[0].i + 1}!`;
  }

  return (
    <div className="sp-screen-center" style={{ background: "linear-gradient(180deg,#ff8c42,#ff4b5c)" }} data-testid="final-screen">
      <div className="sp-card" style={{ minWidth: 440, textAlign: "center" }}>
        <h1 className="sp-title" style={{ fontSize: 56, color: "#ff8c42", margin: 0 }}>النتيجة النهائية</h1>
        <div style={{ fontSize: 30, fontWeight: 800, marginTop: 10, color: "#1f1f2e" }}>{winnerText}</div>
        <div style={{ marginTop: 20 }}>
          {Array.from({ length: playerCount }, (_, i) => ({ i, s: scores[i] })).sort((a, b) => b.s - a.s).map((r, idx) => {
            const p = PLAYER_COLORS[r.i];
            return (
              <div key={r.i} style={{
                display: "flex", alignItems: "center", gap: 12, padding: 12,
                marginBottom: 8, background: idx === 0 ? "#ffd23f" : "#fff",
                borderRadius: 14, border: "3px solid #1f1f2e",
              }}>
                <div style={{ fontSize: 28 }}>{idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : "🏅"}</div>
                <div style={{ width: 30, height: 30, background: p.hex, borderRadius: "50%", border: "3px solid #1f1f2e" }} />
                <div style={{ flex: 1, fontWeight: 700, textAlign: "left" }}>اللاعب {r.i + 1}</div>
                <div style={{ fontSize: 24, fontWeight: 800 }}>{r.s}</div>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button className="sp-btn success" data-testid="play-again-btn" onClick={() => window.location.reload()} style={{ flex: 1 }}>
            <RotateCcw size={18} style={{ verticalAlign: "middle", marginRight: 4 }} /> العب مرة أخرى
          </button>
          <button className="sp-btn info" data-testid="final-home-btn" onClick={onExit} style={{ flex: 1 }}>
            <Home size={18} style={{ verticalAlign: "middle", marginRight: 4 }} /> القائمة
          </button>
        </div>
      </div>
    </div>
  );
}
