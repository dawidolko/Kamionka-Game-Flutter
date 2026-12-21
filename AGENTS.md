# Kamionka

A farm-and-quarry game in Dart and Flutter, web first. Early development.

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

- `dart pub get` at the root (pub workspace)
- `dart analyze --fatal-infos data packages`
- `cd packages/kamionka_rules && dart test`
