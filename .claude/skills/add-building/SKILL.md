---
name: add-building
description: Adds a workshop, animal house or decoration to Kamionka - balance row, sprite, texts in both languages, and the checks. Use for 'add a building', 'new workshop', 'new decoration'.
---

# Add a building

1. **Balance.** Add a row to `data/balance/buildings.json`: `id`, `kind` (`workshop` or `decor`), `size`, `level`, `limit`, `cost`, `growth`, `seconds`, `maxLevel`, `charm`, and `recipes` for a workshop. Every item of a cost or recipe must be obtainable at a lower level; the data test checks that ids exist, not that the order makes sense.
2. **New goods.** An output that does not exist yet needs a row in `items.json` and an icon `item_<id>` in `tools/art/src/goods.mjs`. Its price is at least the price of the inputs plus the time (see `docs/economy.md`).
3. **Sprite.** Add a model to `workshops.mjs` or `decor.mjs` in `tools/art/src/` (skill `art-render`). The frame is called `b_<id>`. Its outline must differ from every other building. Run `npm run art b_<id>` in `tools/`, which also renders it under snow, and look at both.
4. **Texts.** `building.<id>` and `building.<id>.text` in `app/assets/lang/pl.json` and `en.json`; `item.<id>` for new goods.
5. **Extras, when they fit.** A chimney in `_chimneys` and a light in `_lights` of `app/lib/src/world/farm_map.dart`; a task in `quests.json` with `quest.<id>` texts; a trade in `bot_farm.dart` so neighbours own one.
6. **Checks.** Push to a branch. CI runs the data test, the texts test and the simulator. Read the table of the simulator (skill `balance-check`).
7. Update `CHANGELOG.md`, and `docs/TODO.md` when a box is done.
