# monsoon-postman

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/tukangfitnah/monsoon-postman/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/tukangfitnah/monsoon-postman/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Monsoon Postman — 48 mail contracts, 12 airfields, 8 weathers, 9 aircraft
systems, 120 route stamps, 6 lit cockpit gauges, 1 volcano.**

You fly the mail in a cream-and-teal bush plane. Pick a contract off the
board — vaccine cooler to the jungle clearing, wedding cake through the
monsoon squall, exam papers over the snow pass — take off, thread the gold
MAIL GATE rings strung along the route (centre hits are bullseyes and build
a combo), then land on the destination runway: aligned, gentle sink, on the
centreline, fragile cargo forgiving nothing. Every delivery earns a medal
from S (Sky Postmaster) to D (Mostly Delivered), banks its pay, and inks a
route stamp into the 120-stamp book.

- **48 contracts** across **12 named airfields** — Kampung Home, Port Sable,
  Mangrove Delta, Terrace Rice, Red Mesa, Snow Pass, Volcano Foot, Mirror
  Lake, Jungle Clearing, Dune Post, Cliff Light, Signal Hill — each with its
  own runway heading, elevation, tower and terrain family, plus free flight.
- **8 weathers:** Dawn Calm, Trade-Wind Noon, Golden Hour, Monsoon Squall
  (rain, gusts, crosswind), River Mist, Violet Dusk, Night Mail (stars,
  moon, lighthouse beams), Snow Pass Blow — switchable mid-flight, keys 1–8.
- **9 aircraft systems:** throttle & engine, lift & stall with horn,
  bank-to-turn coordination, rudder, 3-stage flaps, retractable gear, wheel
  brakes, fuel burn & refuel, wind/gust/turbulence. Ground roll, PAPI glide
  lights, approach strobes, touchdown grading on sink, centreline,
  alignment and speed.
- **Two cameras:** chase view with the aeroplane in frame (spinning prop,
  deflecting ailerons, drooping flaps, gear legs, nav lights, strobes,
  wingtip vortices, mail sacks) and a cockpit with six lit gauges,
  annunciators, moving yoke and throttle quadrant. HUD shows altitude,
  speed and heading on tapes and a compass ribbon, plus flight-path marker,
  pitch ladder, gate guidance and a 12-airfield chart minimap.
- **Living world:** snow ridge, mesa band, jungle hills, rice-paddy
  patchwork with flooded glints, sea glitter, a smoking volcano, 900 seeded
  palms/houses/turbines/cranes/lighthouses, drifting clouds, four traffic
  aeroplanes, a bird flock, rain and snow. Procedural engine, wind, chime,
  stall-horn and fanfare audio — no files, no network.

Controls: arrows/WASD fly, Q/E rudder, Shift/Ctrl throttle, F flaps, G gear,
Space brake, C camera, M mouse yoke, T refuel, P pause, R restart, H help.

## Run it

```sh
node main.ts            # writes game/, screenshots/ and dossier.json to /output
# or play it: serve the game folder and open it in desktop Chrome
python3 -m http.server --directory game 8080   # then http://localhost:8080
```

Screenshots are real renders of the game's own code via its deterministic
`?shot=board|gate|cockpit|night` scenes.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
