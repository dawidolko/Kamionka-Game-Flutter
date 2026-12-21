# TODO

The road to a full game, in milestones. A box is ticked when the work is in `main` and a CI run covers it.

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
- [ ] Game design, economy, art direction and architecture documents

## M1 First playable web build

- [ ] Flutter app with Flame, built and published to GitHub Pages by CI
- [ ] Sprites drawn by scripts in `tools/art`
- [ ] Sounds and music synthesised by scripts in `tools/sound`
- [ ] Isometric map: pan, zoom, tap, place, move
- [ ] Quarry screen with animated slides
- [ ] Sow, water and harvest from the map
- [ ] Build list with prices, limits and levels
- [ ] Barn with selling
- [ ] Save on the device, export, import, delete
- [ ] Settings: sound, music, language, reduced motion, text size, colour-blind aid, left hand
- [ ] Polish and English with a test for equal keys
- [ ] Real screenshots in the README

## M2 Neighbours

- [ ] Visit computer-run farms and help on three spots a day
- [ ] Visitors' log and the effect of cheer on energy and growth
- [ ] Weekly league with five tiers
- [ ] Friends ranking
- [ ] Postcard exchange screen
- [ ] Groups of farms with a shared goal

## M3 A living village

- [ ] Order board and tasks in the interface
- [ ] All animal houses and workshops with their own art
- [ ] Seasons, weather, day and night on the map
- [ ] Decorations and charm
- [ ] Achievements
- [ ] Weekly fair with a theme
- [ ] More crops, recipes and rock beds
- [ ] Balance passes, each with numbers from the simulator

## M4 Accessibility and quality

- [ ] Farm as a list, playable without the map
- [ ] Keyboard control of the map and the quarry
- [ ] Screen reader pass in both languages
- [ ] Contrast check of every interface colour (WCAG 2.2 AA)
- [ ] Frame time budget on a mid-range phone
- [ ] Widget and screenshot tests

## M5 More platforms

- [ ] Installable web app that starts offline
- [ ] Android build
- [ ] iOS build
- [ ] Desktop builds

## M6 Optional online play

- [ ] `server/`: Dart, SQLite, WebSocket, self-hosted
- [ ] Friends without postcards
- [ ] League with real people
- [ ] Limits against abuse, data export and deletion
