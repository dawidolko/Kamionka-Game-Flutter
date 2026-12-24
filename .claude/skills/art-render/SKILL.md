---
name: art-render
description: Models, changes or renders pictures of Kamionka with the three.js scenes and packs the sheets. Use for 'draw', 'new sprite', 'change the look of', 'rebuild the art'.
---

# Render the art

- Rules of the style: `docs/art-direction.md`. The models are ours. Surfaces come only from Poly Haven or ambientCG under CC0: add the name to `tools/art/surfaces.json` and to `docs/credits.md`. No finished pictures or models of others, no image generators.
- `cd tools && npm install && npm run surfaces` once. It needs a headless Chromium: `npx playwright-core install chromium-headless-shell`, or `KAMIONKA_BROWSER` with a path.

## Where things are

`tools/art/src/`:

- `catalogue.mjs`: the name of every frame, its scene and the box it is cut from.
- `houses`, `workshops`, `decor`, `nature`, `crops`, `animals`, `wagon`, `quarry`: the map. `rocks`, `goods`, `signs`, `faces`: the interface. `ground`, `textures`: what tiles. `views`: the title and the mark.
- `tile` (places on the map), `shapes`, `blob`, `roofs`, `walls`, `plants`, `props`: parts to build with. `surfaces`: materials by name. `stage`: cameras and light.

## Steps

1. Write a function that returns `group(...)`. Place parts with `at(x, y, z)` in tiles and units of height; the anchor is the back corner of the lowest tile.
2. Look at it alone: `node art/look.mjs /tmp/look.png 2 b_mill b_kiln`. `WINTER=1` lays snow.
3. `npm run art b_mill` renders one picture and packs the sheets again, `npm run art b_` a whole group, `npm run art` everything.
4. `npm run views` for the title and the sharing picture, `npm run icon` for the mark.
5. A warning that a picture touches its box means that its box in `catalogue.mjs` is too small.

## Rules

- Same input, same output: `seeded(n)`, never `Math.random()`.
- Look at the picture at double size and next to its neighbours: outline, holes between walls and roof, parts that float, shadows cut off.
- All pictures together stay under 5 MB and no sheet is wider than 4096 pixels.
- Commit the scene and its pictures together.
