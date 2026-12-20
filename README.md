# GLOAMWING — Dusk Mail over the Ember Isles

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/ToolUser-MyConcept/makefun-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/ToolUser-MyConcept/makefun-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

An original offline flight game. You fly the cedar-and-brass mail boat
*Gloamwing* through six dusk sorties over a volcanic archipelago: thread amber
ring gates, crab into crosswinds, drop mail pouches on lit jetties, punch
through ashfall and a storm line by lighthouse light, refit at each harbour,
and put her down on the home strip at dawn for a graded landing.

- Chase view over recognisable terrain: harbour towns with lit windows, rock
  spires, Mount Vesper smoking, a sweeping lighthouse, sun-glitter sea.
- Lit cockpit dashboard: airspeed, altitude, fuel and hull gauges, compass
  tape, throttle bar, route strip, altitude / speed / heading on the HUD.
- Complete loop: title → briefing → flight → debrief → harbour refit →
  next sortie → dawn grade. Crash, fuel and hull failure states included.
- Procedural everything: canvas art and WebAudio engine/wind/chimes.
  No network requests, no external assets, no build step.

Controls: ← → / A D bank · ↑ ↓ / W S climb & dive · SHIFT / CTRL throttle ·
SPACE drop mail pouch · hold mouse to steer · P pause · M mute.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser.
Screenshot states: `?shot=start|play|storm|land&seed=1`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
