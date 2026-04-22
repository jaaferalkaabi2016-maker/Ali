import { useState, useCallback } from "react";
import Lobby from "./Lobby";
import GameHub from "./GameHub";
import { MINIGAMES } from "@/lib/constants";

const SCREEN = {
  LOBBY: "lobby",
  PLAYING: "playing",
};

export default function GameApp() {
  const [screen, setScreen] = useState(SCREEN.LOBBY);
  const [config, setConfig] = useState(null);

  const startGame = useCallback((cfg) => {
    setConfig(cfg);
    setScreen(SCREEN.PLAYING);
  }, []);

  const backToLobby = useCallback(() => {
    setScreen(SCREEN.LOBBY);
  }, []);

  return (
    <div className="sp-root" data-testid="sp-root">
      {screen === SCREEN.LOBBY && (
        <Lobby onStart={startGame} allGames={MINIGAMES} />
      )}
      {screen === SCREEN.PLAYING && (
        <GameHub config={config} onExit={backToLobby} />
      )}
    </div>
  );
}
