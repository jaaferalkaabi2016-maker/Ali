# Stick Party — Web Party Games PRD

## Original Problem Statement
بناء لعبة ويب مستوحاة من ألعاب الحفلات (Stickman Party style) مع:
- 8+ ألعاب مصغرة
- 4 لاعبين دائماً (لاعب بشري واحد + 3 بوتات ذكاء صناعي، أو حتى 4 بشر)
- وضع فرق 2×2
- شخصيات stickman متوهجة
- نظام عملات ومتجر (ألوان/سيارات/دبابات/آثار)
- نظام ذخيرة 5 طلقات تُعبّأ كل 1.5 ثانية
- Tank Battle بتحكم خاص (دوران تلقائي + زر واحد فقط)
- تحكم باللمس: إفلات العصا = إطلاق (بدون زر أكشن منفصل)
- إعلانات placeholder بين الجولات
- التحويل لـ APK ونشر في Google Play لاحقاً

## Architecture
- React 19 + HTML5 Canvas per minigame
- Pure frontend: localStorage للعملات والمخزون (لا حاجة لـ backend حالياً)
- FastAPI + MongoDB جاهزان للاستخدام لاحقاً (Leaderboard, Cloud saves)

## Files Structure
```
/app/frontend/src/
├── App.js
├── stickman.css
├── components/
│   ├── GameApp.jsx        # Router: home/cup/players/grid/playing/shop
│   ├── Lobby.jsx          # Home + CupSelect + PlayerCount + MiniGameGrid
│   ├── Shop.jsx           # Tabs: سيارات / دبابات / آثار + ألوان شخصيات
│   ├── GameHub.jsx        # Intro, AdInterstitial, RoundResult, Final
│   └── minigames/
│       ├── _shared.jsx    # TouchControls (release=action), TankButton, AI helpers, ammo
│       ├── TankBattle.jsx # Auto-rotate, single button, ammo bar
│       ├── CarRace.jsx    # 3-lap oval + skins + trails
│       ├── SwordFight.jsx # Side-scroll + platforms + AI
│       ├── TugOfWar.jsx   # Mash action + AI auto-taps
│       ├── DodgeRun.jsx   # Obstacle dodging + AI
│       ├── Archery.jsx    # Aim+charge+release + AI archer
│       ├── HotBomb.jsx    # Pass bomb + AI chase/flee
│       └── CoinRush.jsx   # Collect coins + AI pickup
└── lib/
    ├── constants.js       # Colors, keymaps, MINIGAMES, CUPS
    ├── store.js           # localStorage: coins, inventory, equipped
    ├── draw.js            # drawGlowStick, drawCarSkin, drawTankSkin, trails
    ├── useKeyboard.js
    └── useGameLoop.js
```

## Iteration 2 (Jan 2026) — DELIVERED ✅
- **Glowing Stickman characters** (red/blue/yellow/green glow aura)
- **New flow**: Home → Select Cup → Number of Players → Select Games → Play
- **4 Cups**: Random (5r), Championship (8r), 2×2 Team (6r, requires 4), Tank Battle (tank-only)
- **4 colored P-boxes**: 1P red, 2P blue, 3P yellow, 4P green
- **Always 4 players** — AI bots fill seats beyond human count
- **Shop** with 3 tabs:
  - Cars: Classic (0), Sport (150), Monster (300), Rocket (500)
  - Tanks: Classic (0), Heavy (200), Sniper (350), Nuke (600)
  - Trails: None, Fire, Ice, Sparkle, Rainbow (0-400)
  - Character colors (4 free base)
- **Coins** (500 starter) in localStorage, +20/round, +50 tournament finish, +100 via "ad"
- **Ammo system**: 5 shots, +1/1.5s, displayed as dots above unit
- **Tank Battle special controls** (per user request):
  - Tank rotates continuously and automatically
  - Single 🔥 button (NO joystick) for humans
  - Hold button → tank stops rotating + drives forward in current direction
  - Press edge → fires bullet
- **Joystick release = action** on all other games (no separate action button)
- **AI bots** in every minigame (chase, flee, dodge, aim, collect behaviors)
- **Ad interstitial** between rounds (5s placeholder, skip after)
- **Trail particles** behind equipped car/tank (fire, ice, sparkle, rainbow)

## Verified via Automation ✅
- Home → Cup Select → Player Count (1P) → Game Grid → Tournament start
- Tank Battle: 1 human red tank + 3 AI bots (green/blue/yellow) all active
- Tank firing produces bullets; AI tanks kill each other (score 1-0-1-1)
- Shop: Tabs work, item cards show price, Classic equipped state
- 500 coin badge displayed everywhere

## Known Limitations / Next Iteration
- [P1] Daily Spin Wheel (deferred to save budget)
- [P1] Daily / Permanent Missions
- [P1] SFX + background music
- [P1] Portrait mobile layout tuning
- [P2] 4-6 more mini-games inspired by videos (Ghost Attack, Sea Battle, Beach Tennis, Pool Battle)
- [P2] Capacitor wrapper for APK → Google Play
- [P2] Real AdMob integration (after APK)
- [P2] Google Play Billing for premium items (needs $25 developer account)

## Revenue Notes
- Shop items use coins (soft currency). Premium $ items will need Stripe/Google Play Billing later
- Ad placeholder ready to be swapped with AdMob SDK when APK-wrapped

## Next Action Items
1. اختبار المستخدم وجمع تعليقات
2. لو راض → إضافة عجلة يومية + مهام في التكرار القادم
3. ثم 4-6 ألعاب مصغرة جديدة (من الفيديوهات المرجعية)
4. تغليف APK عبر Capacitor للاستعداد لـ Google Play
