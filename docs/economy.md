# Economy

How value flows through the farm, what the numbers aim at and how they are checked. The numbers themselves live in `data/balance/*.json`; this page explains them and must not repeat all of them.

## The loop

Energy turns into rock, rock into materials, materials into buildings. Fields and animals turn time into goods, goods into coins and experience. Visits turn kindness into energy. Every loop feeds another one, so no part of the farm is only for show.

| Resource | Comes from | Goes to |
| --- | --- | --- |
| Energy | time, a better house, guests, a new level | strikes, watering, help at a building site |
| Rock, clay, ore | the quarry, gifts, the caravan | cutter, kiln, smithy, first buildings |
| Blocks, bricks, lime, bars | workshops, the caravan | buildings, upgrades, land |
| Crops and animal goods | fields and animal houses | kitchen, animals, orders, the market |
| Coins | orders, the market, tasks, badges, visits, the league, the guild | seeds, buildings, upgrades, land, the caravan |
| Agates and amethysts | deep beds of rock, badges, the league, the guild | the statue; more uses are on the [list](TODO.md) |

Nothing is sold for real money, and there is no currency that hides a price.

## Prices

- The price of an item in `items.json` is what the market pays. A test makes sure that every recipe and every harvest adds value.
- An order pays 1.35 of the market price, and up to a quarter more for a pretty farm. Orders are the best use of goods.
- The market pays the full price for the first 40 pieces of one thing a day and half after that. It is a floor for everything, not a job.
- The caravan sells materials for 2.5 of the market price. It comes every eight hours with four bundles sized for the level of the farm.
- What does not fit into the barn is sold at half price, so a full barn costs money but never blocks a harvest.

## Growth of costs

- Coins of an upgrade grow by 1.9 a level, materials by 1.45, time by 2.1. When materials grew as fast as coins, the tenth level of a house asked for more blocks than a month of digging gives.
- From the second level on, an upgrade also asks for a material of its age: blocks, then bricks, iron and copper.
- Land costs coins and blocks and asks for a level, so the map opens in step with the workshops.

## Energy

40 points and one more every 40 seconds. A full bar comes back in under half an hour, faster with guests: each bonus lasts a day, raises the cap by 3 and the speed by 4 percent, up to twenty bonuses. A farm with many friends digs about twice as much as a lonely one. Helping others costs no energy, so an empty bar is a reason to visit someone.

## League and guild

- A week of points for a keen player is about 10 000, for a casual one about 2 500. The league asks for 1 200 to 11 500 points for an average rival, depending on the tier, so both find a tier where the place is open.
- Rivals are computed from the week and never look at the score of the player.
- The goal of a guild is all that its members will give until Sunday plus one share. The share is set so that a casual farm can carry it.

## How it is checked

`dart run tool/simulate.dart 14 1` in `packages/kamionka_rules` plays two weeks with two simple players on the real rules. CI prints the table in the summary of every run. The keen one plays five visits of ten minutes a day, the casual one two visits of five minutes.

What the run of 22 December 2026 showed (CI run 50934311569):

| Player | Day | Level | Coins | Fields | Workshops | Orders | House, barn, quarry | League |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| Keen | 1 | 7 | 1 177 | 10 | 7 | 8 | 2, 2, 1 | clay |
| Keen | 7 | 15 | 27 287 | 18 | 10 | 63 | 4, 5, 3 | clay, first |
| Keen | 14 | 21 | 16 269 | 24 | 11 | 140 | 6, 6, 3 | brick, first |
| Casual | 1 | 5 | 518 | 8 | 4 | 3 | 2, 2, 1 | clay |
| Casual | 7 | 9 | 2 200 | 11 | 7 | 26 | 2, 2, 2 | clay, first |
| Casual | 14 | 12 | 662 | 15 | 10 | 35 | 2, 2, 2 | brick, fifth |

The players are simple: they strike the largest group, build the cheapest thing first and never save up. Read the table as a comparison between two versions of the numbers, not as a promise.

## Aims

- The first workshop within ten minutes, seven on the first day of a keen player.
- Something new to unlock on every day of the first two weeks.
- Coins worth about one evening of play in the purse, not a week of it.
- A casual farm that is about half as far as a keen one, not a tenth.

## Known problems

- The keen player skips the quarry for cheaper upgrades and meets iron late. The table does not say yet whether people would do the same.
- Coins of a keen player still swing between 1 000 and 40 000.
- Agates have one use.
- Long crops pay less for an hour in the field than short ones for somebody who comes back every few minutes, and the difference is larger than it should be.
