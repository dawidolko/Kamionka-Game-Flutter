# Kamionka

A farm-and-quarry game in Dart and Flutter, web first, live at https://dawidolko.github.io/Kamionka-Game-Flutter/. How it fits together: `docs/architecture.md`.

## Rules

- `packages/kamionka_rules` holds every rule in pure Dart. It never reads a clock and never uses `Random`: time is a parameter, chance is the `Rng` in the save.
- Numbers live in `data/balance/*.json`, never in code.
- English code, commits and docs. Every string a player sees goes through the language files, Polish and English with the same keys.
- Name, art, sound and texts are the project's own. Copy nothing from other games.
- No real money, ads, trackers or accounts.
- One header comment per file that says what it is for.
- `docs/TODO.md` and `CHANGELOG.md` tell the truth: tick a task only when a CI run proves it.
- Commits: imperative, saying why.

## Commands

- `flutter pub get` at the root (pub workspace)
- `flutter analyze --fatal-infos`
- `cd packages/kamionka_rules && dart test`, and `dart run tool/simulate.dart 14 1` after a balance change
- `cd app && flutter test`, `flutter run -d chrome`
- `cd tools && npm run art`, `npm run icon`, `npm run sound`

No SDK at hand: push to the branch `work`, CI does all of it and leaves the formatter's patch as an artefact. A green push to `main` publishes the game.
