---
name: art-render
description: Draws or changes sprites of Kamionka with the SVG scripts and packs the sheets. Use for 'draw', 'new sprite', 'change the look of', 'rebuild the art'.
---

# Draw the art

- Rules of the style: `docs/art-direction.md`. No downloaded pictures, no image generators.
- Sources: `tools/art/src/` - `iso.mjs` (projection, blocks, roofs, the paint filter), `materials.mjs` (stone, brick, planks, thatch), `buildings.mjs`, `nature.mjs`, `crops.mjs`, `quarry.mjs`, `rocks.mjs`, `icons.mjs`, `portraits.mjs`.
- `cd tools && npm install`, then `npm run art` for the sheets, `npm run icon` for the mark of the game, `node art/scene.mjs` for the composed village.
- A sprite is anchored on the back corner of its lowest tile. Draw it with `block`, `wallLeft`, `wallRight` and `roofX`, and the anchor is right by itself.
- Same input, same output: use `seeded(n)`, never `Math.random()`.
- Always look at the sheet afterwards: cut edges, holes between walls and roof, a missing shade on the right side.
- Commit the script and its output together.
