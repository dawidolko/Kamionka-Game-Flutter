# Kamionka

A farm-and-quarry game in Dart and Flutter, web first, live at https://kamionka.dawidolko.pl/. How it fits together: `docs/architecture.md`.

## Rules

- `packages/kamionka_rules` holds every rule in pure Dart. It never reads a clock and never uses `Random`: time is a parameter, chance is the `Rng` in the save.
- Numbers live in `data/balance/*.json`, never in code.
- English code, commits and docs. Every string a player sees goes through the language files, Polish and English with the same keys.
- Name, texts, models and pictures are the project's own. Copy nothing from other games. The surfaces of the models are CC0 photographs from Poly Haven: each one is listed in `tools/art/surfaces.json` and `docs/credits.md`. Sounds and music are real recordings under CC0, CC BY or in the public domain: each one is listed in `tools/sound/sources.json` and its author is named in the settings of the game.
- No real money, ads, trackers or accounts.
- One header comment per file that says what it is for.
- `docs/TODO.md` and `CHANGELOG.md` tell the truth: tick a task only when a CI run proves it.
- Commits: imperative, saying why.

## Commands

- `flutter pub get` at the root (pub workspace)
- `flutter analyze --fatal-infos`
- `cd packages/kamionka_rules && dart test`, and `dart run tool/simulate.dart 14 1` after a balance change
- `cd app && flutter test`, `flutter run -d chrome`
- `cd tools && npm run surfaces` once, then `npm run art`, `npm run views`, `npm run icon`, `npm run sound`

No SDK at hand: push to the branch `work`, CI does all of it and leaves the formatter's patch as an artefact. A green push to `main` publishes the game.

<!-- standard:start -->
## Shared rules

The same in every repository of the owner. Their source is `standard/` in [dawidolko/dawidolko](https://github.com/dawidolko/dawidolko/tree/main/standard).

- Code, file names, commits and docs are in English. Visible texts live in the language files, with the same keys in every language, where the project has them.
- A source file opens with one block comment that says what it is for. No other comments unless the reason cannot be read from the code, and then as a block.
- Never invent a number, a review, a client or a source. An unknown value stays empty.
- Never commit a secret. Keys come from the environment.
- A change that a user can see updates `README.md`, `CHANGELOG.md` and the docs in the same commit.
- Interface: WCAG 2.2 AA, no sideways scroll at 320 px, reduced motion respected. Look at real pictures before calling it done (skill `ui-review`).
- Commits are short, in the imperative, and carry no trailers of tools.
- Skills for this repository: `add-building`, `add-crop`, `art-render`, `balance-check`, `commit`, `new-screen`, `release`, `repo-standard`, `sound`, `ui-review`.
<!-- standard:end -->
