# Faradeck — Every drive, LIVE

Phone-only live vehicle tracking. A driver files a trip in advance like a
flight plan (who, vehicle, from → to, departure), gets a share code, and
watchers follow the drive live on a map — position along route, speed,
heading, live ETA vs planned ETA, distance traveled/remaining, % complete,
moving/stopped, and honest **LIVE / STALE (>60 s) / ENDED** states. Live
telemetry also runs outside filed trips. Driver and watcher see the *same*
configurable dashboard ("Ride Shotgun").

No sign-in. No dongle. No fake engine data — fuel is a clearly labelled
**EST** (tank size + MPG − miles driven); RPM/coolant/fault codes are never
shown because they require OBD hardware this product deliberately skips.

## Run it

It's a fully static site — serve the folder with anything:

```bash
python3 -m http.server 8931
# → http://localhost:8931/
```

Deploy: drop the folder on GitHub Pages (Settings → Pages → deploy from
branch). Leaflet and mqtt.js are vendored under `vendor/` so the app shell
works even if a CDN is down.

## How live sharing works

- Transport: MQTT over WSS via the public EMQX broker
  (`wss://broker.emqx.io:8084/mqtt`), the same proven pattern as Skybound.
- Topics: `faradeck/<CODE>/pos` (position ~every 5 s), `.../msg`
  (notes, destinations, media sends), `.../event` (SOS, I'm OK, crash, ended).
- A share code is a key: anyone who has it can watch that drive. Treat it
  like one.
- All personal data (trips, vehicles, geofences, passport, recordings)
  lives in the browser's `localStorage` on each device. Nothing is stored
  on a server.

## What's inside

- **Map home** — full-bleed Esri dark map (Light and Satellite styles in Garage), people markers, trip route
  line, geofence circles, live counter strip. An expand button switches
  to a **full-screen map**: all chrome hides except a live status chip
  and an exit button (uses the Fullscreen API where available).
- **Dashboard HUD** — presets Simple / Trip / Care / Tech / Night HUD;
  speed ring, compass, elevation, G-force (phone motion), battery, fuel EST
  with a big "I filled up" reset.
- **Trips** — file with real routing (OSRM; straight-line fallback is
  labelled when the router is unreachable), Arrivals Board, watch-by-code.
- **Care** — SOS, I'm OK check-in, motion-spike crash-suspect confirm
  countdown, geofences with enter/exit events, set-once watcher alert rules
  (overspeed / off-route / late / arrived), 2 h fatigue nudge.
- **Media Deck** — location-aware radio (Radio Browser API, NOAA Weather
  Radio section, favorites), free-TV launch panel + local affiliate "watch
  live" links by nearest market, Send to Driver prompts, Things To Do
  when parked (OpenStreetMap/Overpass).
- **Comms** — watcher→driver notes and destinations (big NAVIGATE?
  prompt starts in-app directions), voice notes via MediaRecorder.
- **In-app directions** — every Directions action (tap-the-map spot
  sheet, driver cards, trip detail, replay stops, parked car, nearby
  places) routes inside Faradeck: OSRM road route drawn on Faradeck's
  own map with a turn-by-turn panel (distance, drive time, steps).
  "Open in Maps" remains as a secondary button in the panel and opens
  in a new tab — Faradeck's own tab is never navigated away.
- **Dashcam** — camera preview + incident clip recording with download
  (mounted/parked use).
- **Convoy** — multiple codes on one map with live gap distances and a
  regroup threshold.
- **Replay Theater** — recorded drives with playhead + synced gauges,
  stop list, print-friendly trip summary, and a **Black-Box Packet**
  (JSON export).
- **Trip Passport** — automatic state stamps via reverse geocoding.
- **Tour Radio** — nearest-town story cards from Wikipedia with
  text-to-speech narration.
- **Backseat Mode** — plate game, bingo, trivia, are-we-there-yet bar.
- **Garage** — vehicle profiles, manual maintenance reminders, units
  (mph/km/h), EN/ES UI labels, map style, demo-data controls.
- **OBS overlay** — open `index.html?overlay=FD-XXXXX` as a browser
  source for a clean broadcast readout.
- **Driver auto-simplify** — above ~10 mph the driver UI collapses to a
  big speed + ETA bar with SOS / I'm OK.

## Demo data

First run seeds a demo cast (Dad — Winsted → El Paso; Robert — Las Cruces
hop; Dolores — finished drive), every row flagged and badged **DEMO**,
animating along plausible routes. Garage → "Remove demo data" deletes
*only* demo rows; real data is never touched.

Deep links for testing: `?view=dash|trips|people|garage`,
`?scene=media|replay|backseat|…`, `?focus=FD-DAD01`, `?overlay=FD-DAD01`,
`?mapfull=1` (open straight into the full-screen map),
`?hudfull=1` (open straight into the full-screen HUD; add `&preset=night`
etc. and `&focus=FD-DAD01` to aim it).
