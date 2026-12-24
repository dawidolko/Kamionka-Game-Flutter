# Art direction

## The idea

*Kamionka* is a Polish name for a stony place. The game looks like a miniature village on a table, photographed on a sunny afternoon: small models of stone, thatch and timber, soft shadows, friendly proportions. The interface is made in the same workshop: painted boards, white cards, thick buttons and little objects for icons.

## The world

- Isometric, two to one. A tile is 96 by 48 units, pictures are rendered at two pixels to a unit.
- Real geometry with photographed surfaces under one sun from the upper left and a wide sky. No drawn outlines and no paper grain: edges are read from light.
- Buildings are made of the things the player digs and makes: rubble, limestone, brick, timber, thatch, shingles.
- Every building can be told apart by its outline alone and shows its work: the sails of the mill, the fire of the kiln, the awning of the bakery, the hives of the apiary.
- Colours of roofs belong to the building, so the village is not one brown: red shingles for the mill and the bakery, patina for the hen house, blue for the dairy, slate for the smithy.
- Crops differ by shape and by colour, half-grown and ripe. A ripe field can be told from a growing one without its sign.
- Rocks of the quarry differ by outline first and by colour second, for players who see colours differently. The signs on the rocks are an option on top.
- People are turned wooden toys in simple clothes. No realistic faces.
- The ground is one seamless meadow. Large soft patches of light and dark lie over it, so that the repeat is not seen.
- Seasons tint grass and leaves only. Winter has its own pictures, with snow on roofs, trees and terraces, fetched when winter comes.
- At night the whole map is multiplied by one blue, and windows and fires shine through from their own sheet.

## The interface

| Colour | Value | Used for |
| --- | --- | --- |
| Board blue | `#2A5685` | headings, chosen tabs, the painted boards |
| Deep blue | `#1A3A5C` | messages, edges of blue buttons |
| Card | `#FDFEFA` | cards, plaques, round buttons |
| Linen green | `#EDF3E4` | the ground of a panel |
| Leaf | `#3D7A28` | the main action, one per view, and what is ready |
| Copper | `#C4681F` | progress and rings, never text |
| Alarm | `#AF2F25` | what is missing, always with a second sign |

- **Podkova** for headings, buttons and numbers: a slab serif named after a horseshoe. **Alegreya Sans** for reading. Both under the SIL Open Font License, with Polish letters.
- The painted boards are the signature: the head of a panel, the dock and the sign on the title screen. Nothing else has them.
- Cards have no outlines, only a soft shadow. A rim means something: ready, chosen or focused.
- Buttons have an edge below that sinks when held. A plain button is never the main action.
- Text pairs have a contrast of at least 4.5 to 1.

## Motion

Motion answers what the player did: rocks fall, a sign rises from a field, a button sinks. The world has a slow life of its own (smoke, sails, clouds, animals, rain) that the setting "Less motion" stops.

## How it is made

Every picture is a small three.js scene in `tools/art/src/`. `npm run art` opens a headless browser, renders each scene under many lights, cuts the margins and packs the sheets with a JSON of frames. Shadows and lit windows go to sheets of their own, so no shadow is painted on a wall and windows can shine at night. `npm run views` renders the title screen and the sharing picture, `npm run icon` the mark of the game.

The models and the scenes are the project's own. Their surfaces are CC0 photographs from Poly Haven, listed in [credits.md](credits.md). No image generator is used. All pictures together stay under 5 MB, and no sheet is wider than 4096 pixels.
