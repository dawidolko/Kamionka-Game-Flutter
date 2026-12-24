# TODO

The road to a full game, in milestones. A box is ticked when the work is in `main` and proven: code by a CI run, screens in the live game, art and sound by looking and measuring.

## M0 Foundation

- [x] Balance tables, checked against each other by a test
- [x] Seeded random numbers that agree on the Dart VM and in JavaScript
- [x] Calendar: weekly seasons and weather shared by all farms
- [x] Rock face: groups, falls, slides, powder kegs
- [x] Save format with a version and migrations
- [x] Engine: energy, storage, coins, experience, levels
- [x] Engine: fields, watering, harvest
- [x] Engine: construction, upgrades, moving, land plots
- [x] Engine: workshops and animal houses with queues
- [x] Engine: orders and tasks
- [x] Engine: visits, bonuses, league, friends ranking
- [x] Postcards and bonus codes for real friends, without a server
- [x] Balance simulator that plays the first days
- [x] Strict formatting gate in CI
- [x] Game design, economy, art direction and architecture documents
- [x] Skills for the common jobs in `.claude/skills/`

## M1 First playable web build

- [x] Flutter app with Flame, built and published to GitHub Pages by CI
- [x] Pictures rendered from 3D scenes by the scripts in `tools/art`
- [x] Sounds cut from real recordings and music played by people, by the script in `tools/sound`
- [x] Isometric map: pan, zoom, tap, place, move
- [x] Quarry screen with animated slides
- [x] Sow, water and harvest from the map
- [x] Build list with prices, limits and levels
- [x] Barn with selling
- [x] Save on the device, export, import, delete
- [x] Settings: sound, music, language, reduced motion, text size, signs on rocks, left hand
- [x] Polish and English with a test for equal keys
- [x] Real screenshots in the README
- [ ] Listen to every sound on a phone speaker and correct the levels
- [x] Warn when the game is open in two tabs, so they do not overwrite each other
- [ ] Undo for selling the last pieces something else needs

## M2 Neighbours

- [x] Visit computer-run farms and help on three spots a day
- [x] Visitors' log and the effect of cheer on energy and growth
- [x] Weekly league with five tiers
- [x] Friends ranking
- [x] Postcard exchange screen
- [x] Postcard as a link that opens the friend's farm
- [ ] Postcard as a picture of the farm
- [x] Small talk: neighbours say something that fits their trade, the season and the friendship
- [ ] Gifts for a neighbour from your own barn
- [x] Something new at friendship 5, 10 and 20
- [x] Results of past league weeks
- [x] Groups of farms with a shared goal
- [ ] Prices of land on the map written with a space, like everywhere else
- [ ] A sign of the guild on the gate of the farm
- [ ] Guilds with real friends (needs the server)

## M3 A living village

- [x] Order board and tasks in the interface
- [x] All animal houses and workshops with their own art
- [x] Seasons, weather, day and night on the map
- [x] Decorations and charm
- [x] Achievements with three steps each
- [x] Statistics of the farm
- [ ] Weekly fair with a theme: one good in demand, a stall on the map
- [x] Caravan that sells materials, with a wagon on the road
- [ ] A big order from the caravan, for a whole day
- [ ] More uses for agates and amethysts
- [x] Animals that walk in the yard
- [ ] People on the paths
- [x] Snow on the roofs in winter
- [ ] Blossom in spring
- [ ] Second crop slot of the year: greenhouse
- [ ] Orchard: trees that bear fruit again
- [ ] Fish pond in the flooded part of the quarry
- [ ] More recipes: jam, candles, dyed cloth, garden stoneware
- [ ] Two more beds of rock: marble and obsidian
- [ ] Fossils: a collection found while digging, shown in the house
- [ ] A museum of the village for full collections

## M4 Quarry

- [ ] Show the way a group will fall before the strike, as an option
- [ ] Tools: a wedge for one rock, a rope for a column
- [ ] Boulders that need two strikes
- [ ] Water that runs down and washes gravel
- [ ] Daily face: the same rocks for everybody, a table of the day
- [ ] A quiet mode without energy for playing with the rocks

## M5 Balance

- [x] Simulated player that builds, upgrades, orders and visits
- [x] A second, casual player in the simulator
- [x] Coins do not pile up without end after the first week, see [economy.md](economy.md)
- [ ] Every crop is the best choice for some length of absence
- [ ] The league is open until Saturday for a daily player
- [ ] Every balance pass with numbers in the commit

## M6 Accessibility and quality

- [x] Farm as a list, playable without the map
- [x] Keyboard control of the map and the quarry
- [x] Every button has a name and its own node for screen readers
- [x] The app is tested on three screen sizes in both languages for overflow
- [x] Contrast of every pair of text and background at least 4.5 to 1
- [x] The language switch in sight on the title and the farm, and `?lang=` in the address
- [ ] Full pass with VoiceOver, TalkBack and NVDA in both languages
- [x] The Tab key goes round the farm screen, with a visible ring
- [ ] The whole game played with a keyboard alone
- [ ] Rows of the league read as one sentence
- [ ] Frame time on a mid-range phone, and a budget for it
- [ ] First load under 3 MB before the art, sheets loaded after the title
- [ ] Screenshot tests of the main screens

## M7 More platforms

- [x] Installable web app that starts offline
- [ ] A message when a new version is ready
- [ ] Android build from CI
- [ ] Desktop builds from CI
- [ ] iOS build

## M8 Optional online play

- [ ] `server/`: Dart, SQLite, WebSocket, self-hosted
- [ ] Friends without postcards
- [ ] League with real people
- [ ] The server repeats the player's actions on the same rules
- [ ] Limits against abuse, data export and deletion
