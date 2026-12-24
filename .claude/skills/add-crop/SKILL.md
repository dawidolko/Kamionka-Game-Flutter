---
name: add-crop
description: Adds a crop to Kamionka - balance row, item, two growth sprites, icon and texts. Use for 'add a crop', 'new plant', 'new seed'.
---

# Add a crop

1. `data/balance/crops.json`: `id`, `level`, `cost`, `yield`, `seconds`, `xp`. A longer crop pays more per harvest and less per minute, so both a quick visit and a long absence have a good choice.
2. `data/balance/items.json`: the same `id` in the group `crop`, with a price so that `yield * price` is above `cost`.
3. `tools/art/src/crops.mjs`: add the plant with `mid` and `ripe`. Ripe must be told from half-grown by shape, not only by colour. The first stage is shared.
4. `tools/art/src/goods.mjs`: the icon `item_<id>`.
5. `npm run art c_<id>_mid c_<id>_ripe item_<id>` in `tools/`, then look at both sheets.
6. `item.<id>` in both language files.
7. Give the crop a use: a recipe, or orders alone if it is cheap.
8. CI, then the skill `balance-check`.
