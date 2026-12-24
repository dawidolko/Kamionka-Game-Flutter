# Architecture

```
data/                     balance tables (JSON) as an asset package
packages/kamionka_rules/  every rule of the game, pure Dart
app/                      Flutter and Flame: map, quarry, panels, sound
tools/                    Node scripts that render the art from 3D scenes and cut the sound from recordings
```

The arrows go one way: `app` knows `kamionka_rules` and `kamionka_data`; the rules know nothing about Flutter, files or the clock.

## Rules

- `GameData` reads the tables. `GameState` is plain data with JSON in and out. `GameEngine` changes the state; its parts in `src/engine/` split the rules by subject.
- An action returns an `Outcome`: either a `Problem` or a list of `GameEvent`s. It never throws for something a player can do.
- Time is a parameter in milliseconds. `tick(now)` catches up with everything that happened since the last call, so a closed game and an open one follow the same path.
- Chance comes from `Rng`, a seeded generator whose state is in the save. The same save and the same actions give the same result on the Dart VM and in JavaScript.
- Neighbours, seasons, weather and league rivals are computed from their name and the time, so nothing about them is saved.

## App

- `state/game.dart` holds the only `GameController`. It runs the clock, saves one second after a change, and sends notices to the screens. Panels call `act((engine, now) => ...)`.
- The engine changes in place, so every change publishes a new `GameView` around it.
- `world/` is the map as a Flame game. It reads a `FarmScene` and a `Moment` and draws; it never changes the state. The same map shows the player's farm and a visited one.
- `art/atlas.dart` loads the sheets. Shadows and lit windows are sheets of their own, drawn below everything that stands and over the dark of the night. The winter sheets are fetched the first time winter comes.
- `quarry/rock_face.dart` plays the `StrikeResult` of the engine step by step. The engine has already finished when the first rock starts to fall, so closing the tab in the middle loses nothing.
- `ui/` holds the screens, `ui/panels/` one file per panel, `ui/glaze.dart` the shared parts.
- `web/` has the page, a small bridge for browser functions, and a service worker that asks the network first.

## Save

The save lives in the browser's storage under `kamionka.save`. It has a version; `migrateSave` lifts older ones. A save that cannot be read is put aside under another key, not deleted. Players can take it out as a file or a text and load it elsewhere.

## Checks

CI is the only place where Flutter runs for this project, so it does everything: analysis, tests of the rules and of the app, two simulated weeks, formatting, the web build. A push to `main` that passes is published to GitHub Pages.

The tests of the app start the whole game with real tables, texts and fonts, on three screen sizes and in both languages, and fail on any overflow.

## Later: a server

`server/` will be optional and self-hosted: Dart with `shelf`, SQLite and a WebSocket. It will run the same rules package to check what clients send. The game must stay whole without it.
