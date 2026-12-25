# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Two pages about the game, [in Polish](https://kamionka.dawidolko.pl/o-grze/) and [in English](https://kamionka.dawidolko.pl/en/about/), with pictures and common questions. The loading screen links to them.

### Changed

- Shared links have a new picture: the page itself above a band with the logo, the name and the address.

## [0.2.0] - 2026-12-25

### Changed

- The whole game looks new. Buildings, crops, trees, animals, rocks, goods, signs and faces are small 3D models with photographed surfaces, soft sun and real shadows, instead of drawings with ink outlines.
- The meadow, the road and the quarry have real surfaces, and the title screen shows the village.
- Panels, buttons and the dock are painted boards, white cards and green buttons. What is ready, chosen or focused has a rim, nothing else has.
- Autumn turns the trees and the grass and leaves stones alone.
- A link to the game shows the title screen instead of the icon.
- Every sound and both tunes are new. Strikes, falling rocks, hammers, coins, shovels, water and bells are cut from real recordings, common ones in several takes. The music is played by a consort of guitar and recorders by day and a guitar and lute by night. The computed sounds are gone.
- Sounds are levelled by how loud they are heard, and everything goes quiet when the game is out of sight.

### Added

- Winter lays snow on roofs, trees and the quarry.
- Windows and fires shine at night.
- Trees of more kinds and sizes, and a fence around the farm.
- A list of everything the game borrows, in `docs/credits.md`.
- The sound of the place: hens by day, a fire and crickets by night. It follows the volume of sounds.
- The authors of the music and the recordings are named in the settings.

## [0.1.0] - 2026-12-24

The first version: the whole game in the browser, early but playable.

### Added

- PL and EN side by side at the gate and over the farm, so the language is one tap away. `?lang=pl` or `?lang=en` in the address opens the game in that language.
- Thirteen badges with three steps each and a chronicle of the farm.
- Neighbours say something about their trade, the season or the friendship when you visit.
- A link that opens your farm in the game of a friend, and bonuses sent as links.
- Guilds: three groups of neighbours with one shared goal a week, and a reward with guests.
- Hens, goats and sheep walk beside their houses.
- Presents at friendship 5, 10 and 20, and the places of past league weeks.
- Two open tabs no longer overwrite the save of each other: the older one stops.
- A caravan that sells materials for coins, with a new load every eight hours and a wagon on the road below the farm.
- A casual player in the balance simulator.
- The playable game on the web: title, farm map, quarry, build list, barn, orders, tasks, people, settings, in Polish and English.
- Map with pan, zoom, placing and moving, seasons, weather, day and night, signs over everything that waits.
- Quarry with animated slides, powder kegs, group preview and the haul of the trip.
- Visits to 24 neighbours, guest book, league table, ranking of friends, postcards and bonus codes.
- Settings for sound, music, text size, less motion, signs on rocks, left hand; save as a file or text, import, delete.
- Installable web app that starts without a network.
- Long batches for the cutter, kiln, mill and smithy.
- Documents: game design, economy, art direction, architecture. Skills for the common jobs.
- Balance tables as JSON: items, crops, buildings, rock beds, neighbours, tasks and the calendar.
- Rules package: seeded random numbers, seasons and weather, the save format, the rock face with slides and powder kegs, fields, construction, workshops, orders, tasks, visits, bonuses, the weekly league, and postcards for real friends.
- Simulator that plays two weeks on the real rules and prints the pace in every CI run.
- Art drawn by scripts: 19 buildings, 8 crops, 13 decorations, trees, the quarry in three stages, rock pieces, icons and 24 neighbours.
- Sounds and two tunes computed by a script.
- CI that analyses, tests, builds and publishes the game.

### Changed

- The game has its own address, https://kamionka.dawidolko.pl/. The former one redirects to it, but a farm saved there stays there: the browser keeps saves per address.
- The market pays half after forty pieces of one thing a day.
- Materials of upgrades grow by 1.45 a level instead of 1.9; slides pay a quarter extra per wave instead of a half; gems sell for half as much; the league asks for more.

### Fixed

- The Tab key stayed on the map and never reached the buttons.
- The place of the keyboard was hard to see on round and small buttons.
- Icons with long handles were cut at the edge.
- Rows of a list were read as one long button by screen readers.
