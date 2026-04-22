import { useState } from "react";
import Lobby from "./Lobby";
import GameHub from "./GameHub";
import Shop from "./Shop";
import { MINIGAMES, CUPS } from "@/lib/constants";

export default function GameApp() {
  const [screen, setScreen] = useState("home"); // home | cup | players | grid | playing | shop
  const [config, setConfig] = useState(null);

  const start = (cfg) => { setConfig(cfg); setScreen("playing"); };
  const exit = () => setScreen("home");

  return (
    <div className="sp-root" data-testid="sp-root">
      {screen !== "playing" && screen !== "shop" && (
        <Lobby screen={screen} setScreen={setScreen} onStart={start} cups={CUPS} games={MINIGAMES} />
      )}
      {screen === "shop" && <Shop onExit={() => setScreen("home")} />}
      {screen === "playing" && <GameHub config={config} onExit={exit} />}
    </div>
  );
}
