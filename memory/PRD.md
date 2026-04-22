# Stick Party - Web Party Games PRD

## Original Problem Statement
بناء لعبة ويب مستوحاة من **Stickman Party 2-4 Players** مع 8+ ألعاب مصغرة، وضع فردي/فرق (2v2)، ودعم لوحة المفاتيح واللمس على نفس الجهاز.

## Architecture
- **Frontend**: React 19 + HTML5 Canvas (لكل لعبة مصغرة) + Tailwind + CSS متخصص
- **Backend**: FastAPI + MongoDB (غير مستخدم حالياً - اللعبة تعمل كاملة على الواجهة)
- **No 3rd-party integrations needed** - pure gameplay

## Core Files
```
/app/frontend/src/
├── App.js
├── stickman.css                # Game styling, fonts (Bungee + Fredoka)
├── components/
│   ├── GameApp.jsx             # Screen router (lobby/playing)
│   ├── Lobby.jsx               # Title + setup screen
│   ├── GameHub.jsx             # Round rotation, intro, results, final
│   └── minigames/
│       ├── _shared.jsx         # Canvas hook, touch controls, scoreboard
│       ├── TankBattle.jsx
│       ├── CarRace.jsx
│       ├── SwordFight.jsx
│       ├── TugOfWar.jsx
│       ├── DodgeRun.jsx
│       ├── Archery.jsx
│       ├── HotBomb.jsx
│       └── CoinRush.jsx
└── lib/
    ├── constants.js            # Player colors, keymaps, mini-game list
    ├── useKeyboard.js          # Shared key state + edge detection
    ├── useGameLoop.js          # requestAnimationFrame loop
    ├── useTouchJoystick.js
    └── draw.js                 # Stickman & canvas helpers
```

## What's Implemented (2026-01)
- Bright cartoon UI: Bungee logo, Fredoka body, orange sky, bobbing stickmen, cloud decor
- Title screen → Setup screen → 3-2-1 GO countdown intro → Mini-game → Round result card → Final podium
- 2-4 players on same device
- Team mode (2v2) available when 4 players selected
- Adjustable rounds (3–15) with random mini-game rotation (no repeats until bag empties)
- 8 playable mini-games, all canvas-based:
  1. **Tank Battle** — top-down, ricocheting bullets, walls, respawn
  2. **Car Race** — 3-lap oval track with lap counter
  3. **Sword Fight** — side-scroller w/ gravity, jumps, platforms, HP
  4. **Tug of War** — mash action key, rope flag moves toward winners
  5. **Dodge Run** — per-lane obstacle dodging, last-standing wins
  6. **Archery** — aim + charge + release, moving targets per lane
  7. **Hot Bomb** — pass bomb on touch, fuse explodes holder
  8. **Coin Rush** — collect most coins (bomb coins penalize)
- Keyboard controls: P1 WASD+Space, P2 Arrows+Enter, P3 IJKL+U, P4 Numpad8456+0
- Touch controls: virtual joystick + action button in each screen corner per player
- Scoreboard (HUD) + data-testids throughout
- All rounds accumulate points; ranked podium + team totals at end

## Status
- ✅ Frontend compiles clean (ESLint only warnings)
- ✅ Title → Lobby → Tank Battle (2p) verified via automation (movement works)
- ✅ Title → Lobby → Coin Rush (4p, team mode) verified; 4 joysticks + 4 action buttons render, movement works

## Known Limitations / Backlog (P1–P2)
- [P1] Sound effects & background music (no audio yet)
- [P1] Mobile responsive tweaks — touch button sizes fixed; small phones may overlap HUD
- [P1] Per-game tutorial card (tip under title during intro screen)
- [P2] Persistent leaderboard via MongoDB (backend unused currently)
- [P2] Character customization (hats, skins)
- [P2] Additional mini-games: Paint Splatter, King of the Hill, Hockey, Sumo
- [P2] Improved AI bots to fill empty seats

## Revenue/Engagement Opportunity
💡 **Shareable match recap**: at the final screen, auto-generate a stylized PNG "match summary" with the podium and mini-game highlights that players can share on social. Great virality loop for a party game — captures the "you had to be there" moment and drives new player acquisition.

## Next Action Items
1. Gather playtest feedback on mini-game balance (durations, difficulty)
2. Add SFX (hit sounds, coin pickup, bomb explosion, countdown beeps)
3. Consider adding 2-3 more mini-games from the video references the user will share
4. Mobile tuning pass (portrait layout, bigger touch zones)
