# Kamionka

> A village by a quarry: dig stone, build a farm, help the neighbours

**Early development.** There is nothing to play yet. The repository holds the balance tables and the tested game rules; the playable web build comes next. This page will get a link and screenshots when they exist.

[![CI](https://github.com/dawidolko/Kamionka-Game-Flutter/actions/workflows/ci.yml/badge.svg)](https://github.com/dawidolko/Kamionka-Game-Flutter/actions/workflows/ci.yml)
![Status](https://img.shields.io/badge/status-early%20development-orange)
![License](https://img.shields.io/badge/License-MIT-green)

[Roadmap](docs/TODO.md) · [Changelog](CHANGELOG.md)

![A village drawn from the game's sprites: a quarry with a crane, workshops, fields of wheat, lavender and pumpkins](docs/readme/village.webp)

*Rendered art, not a screenshot: a village composed from the sprites by `tools/art/scene.mjs`.*

---

## The plan

- **Quarry.** Strike groups of rock on a face. Rocks above come down, and a big enough group formed by the fall slides by itself. Deeper beds hold ore and gems.
- **Farm.** Stone and coins pay for fields, workshops, animals and decorations on an isometric map.
- **Neighbours.** Visit other farms and help. The more people leave a bonus on your farm, the more energy you have for the day. Computer-run neighbours fill the village, so the game works offline.
- **Competition.** A weekly league and a ranking of friends.
- **Polish and English**, with sound, music and accessibility settings.
- **No real money, ads, trackers or accounts.**

## What is here today

| Part | State |
| --- | --- |
| `data/balance/` | Items, crops, buildings, rock beds, neighbours, tasks, calendar as JSON |
| `packages/kamionka_rules/` | All rules of the first version, with tests: quarry, fields, building, workshops, orders, tasks, visits, league |
| Balance simulator | Plays two weeks in every CI run |
| `tools/art/` and `app/assets/art/` | Scripts that draw every sprite, and the sheets they made |
| `tools/sound/` and `app/assets/audio/` | Scripts that synthesise the sounds and two tunes, and their output |
| Flutter app | In progress, nothing playable yet |

## Getting started

You need the Dart SDK 3.13 or newer; Flutter 3.50 includes it.

```bash
git clone https://github.com/dawidolko/Kamionka-Game-Flutter.git
cd Kamionka-Game-Flutter
dart pub get
cd packages/kamionka_rules
dart test
```

Art and sound are generated. To draw or play them again you need Node 22 or newer and ffmpeg:

```bash
cd tools
npm install
npm run art
npm run sound
```

## Support

The project is free. You can support further work through [GitHub Sponsors](https://github.com/sponsors/dawidolko) or [Buy Coffee](https://buycoffee.to/dawidolko).

## License

[MIT](LICENSE)

## Author

**Dawid Olko** · [Website](https://dawidolko.pl) · [GitHub](https://github.com/dawidolko)
