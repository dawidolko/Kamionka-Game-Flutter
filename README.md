<p align="center">
  <a href="https://kamionka.dawidolko.pl/"><img src="docs/readme/banner.webp" alt="A village of small models below a limestone quarry: houses, a mill, fields of crops, hives and a wagon" width="100%"></a>
</p>

# Kamionka

> A village by a quarry: dig stone, build a farm, help the neighbours

[![CI](https://github.com/dawidolko/Kamionka-Game-Flutter/actions/workflows/ci.yml/badge.svg)](https://github.com/dawidolko/Kamionka-Game-Flutter/actions/workflows/ci.yml)
![Flutter](https://img.shields.io/badge/Flutter-3.50-0B6FC2)
![Flame](https://img.shields.io/badge/Flame-1.38-A34C1D)
![License](https://img.shields.io/badge/License-MIT-green)

**[Play in the browser](https://kamionka.dawidolko.pl/)** · [Game design](docs/game-design.md) · [Roadmap](docs/TODO.md) · [Changelog](CHANGELOG.md)

[![A grown farm: workshops, eight crops with signs over the ripe fields, and the quarry behind it](docs/readme/farm.webp)](https://kamionka.dawidolko.pl/)

| In the quarry | Visiting a neighbour | The farm at night |
| --- | --- | --- |
| ![A face of rocks with a powder keg and the haul of the trip](docs/readme/quarry.webp) | ![The farm of Hania with signs over the places that need help](docs/readme/visit.webp) | ![The same farm in the dark with lit windows and fires](docs/readme/night.webp) |

*Screenshots of the game, on a computer and on a phone.*

## The game

- **Quarry.** A strike breaks a rock with its whole group. The rocks above come down, and a big enough group formed by the fall slides by itself. Powder kegs clear what is around them. Five beds, from topsoil to a hall of crystals.
- **Farm.** Eight crops, eleven workshops and animal houses, thirteen decorations and land to buy. A caravan brings materials for coins.
- **Neighbours.** Visit 24 farms and help on three spots a day. Friends come back and leave a bonus, and every bonus of the day means more energy, quicker rest and faster growth.
- **Competition.** A weekly league in five tiers, a ranking of friends and thirteen badges.
- **Together.** Join a guild and reach one shared goal a week with farms of a similar trade.
- **Real friends, no accounts.** Your farm fits into a link that you send in any chat. Friends open it, visit you and send a bonus back.
- **Seasons and weather.** A season lasts a real week and is the same for everybody. The map follows the hour of your day.
- **For everyone.** Polish and English with the switch always in sight, sound and music volume, text size, less motion, signs on the rocks, left-handed layout, keyboard control, and a list that does everything the map does.
- **Free.** No ads, trackers, accounts or anything to buy. The game works without a network after the first visit and can be installed.

The neighbours, the league and the guilds are run by the computer, and the game says so.

**State:** early but playable. A server for real players, a weekly fair and more are on the [roadmap](docs/TODO.md).

## How it is made

| Part | What it is |
| --- | --- |
| [`data/`](data) | Every number of the game as JSON |
| [`packages/kamionka_rules/`](packages/kamionka_rules) | All rules in pure Dart. Time is a parameter and chance is in the save, so every run can be repeated |
| [`app/`](app) | Flutter and Flame: map, quarry, panels, sound, texts |
| [`tools/art/`](tools/art) | Small 3D scenes in three.js that render every picture and pack the sheets |
| [`tools/sound/`](tools/sound) | A script that cuts every sound out of real recordings, with their sources |
| [`docs/`](docs) | [Design](docs/game-design.md), [economy](docs/economy.md), [art direction](docs/art-direction.md), [architecture](docs/architecture.md), [credits](docs/credits.md) |

Name, models, texts and numbers are the project's own. The surfaces of the models are CC0 photographs from [Poly Haven](https://polyhaven.com/); [`docs/credits.md`](docs/credits.md) lists each of them. The music is [Village Consort](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1700007) and [Midnight Tale](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900004) by Kevin MacLeod (incompetech.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The sounds are cut from recordings by Gravity Sound and the Work With Sounds project (CC BY 4.0) and by stephan (public domain); [`tools/sound/sources.json`](tools/sound/sources.json) lists each of them. The fonts are Podkova and Alegreya Sans under the SIL Open Font License.

## Getting Started

You need Flutter 3.50 or newer.

```bash
git clone https://github.com/dawidolko/Kamionka-Game-Flutter.git
cd Kamionka-Game-Flutter
flutter pub get
cd app
flutter run -d chrome
```

Tests, and two weeks of a simulated player:

```bash
cd packages/kamionka_rules && dart test && dart run tool/simulate.dart 14 1
cd ../../app && flutter test
```

Pictures are rendered from 3D scenes, and sound is cut from recordings. The scripts fetch surfaces and recordings once. To make them again you need Node 22 or newer, a headless Chromium and ffmpeg:

```bash
cd tools
npm install
npx playwright-core install chromium-headless-shell
npm run surfaces
npm run art
npm run views
npm run sound
```

## Support

The game is free. You can support further work through [GitHub Sponsors](https://github.com/sponsors/dawidolko) or [Buy Coffee](https://buycoffee.to/dawidolko).

## License

[MIT](LICENSE) © [Dawid Olko](https://dawidolko.pl).

## Author

**Dawid Olko**, Fullstack / AI Developer

[Website](https://dawidolko.pl) · [Portfolio](https://olkodawid.dawidolko.pl) · [CV](https://cv.dawidolko.pl) · [LinkedIn](https://www.linkedin.com/in/dawidolko/) · [GitHub](https://github.com/dawidolko)
