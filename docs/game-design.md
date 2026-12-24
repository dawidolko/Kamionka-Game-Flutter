# Game design

What the game is, for whom, and which rules follow from that. Numbers are in [economy.md](economy.md) and in `data/balance/`.

## In one paragraph

You inherit a farm by an old quarry. You strike stone, sell it or build with it, sow, keep animals, fill orders, and visit your neighbours. When you help them, they come back and leave a bonus. The more people drop by in a day, the more energy you have, so a good neighbour digs more than a lone one. Every week the farms meet in a league.

## Who plays it

Somebody with ten minutes, several times a day, on a phone or in a browser tab. The game never asks for a longer session and never punishes a break: crops do not wither, animals do not starve, orders wait.

## The loop

1. **Quarry.** Energy turns into stone, ore and gems. One strike, one point of energy.
2. **Farm.** Stone and coins turn into fields, workshops and levels.
3. **Goods.** Fields and workshops turn time into things worth more than stone.
4. **Orders.** Goods turn into coins, experience and renown.
5. **People.** Help turns into friendship, friendship into visits, visits into cheer, cheer into energy. Back to 1.

## The quarry

A face of 7 by 8 rocks. A strike breaks the struck rock with its whole connected group. The rocks above come down, new ones follow from the top. A group of five or more that forms by falling breaks by itself: a **slide**, and every next slide of the same strike pays more. A strike on five or more, and the first slide, leave a **powder keg**, which breaks everything around it and sets off other kegs.

The decision in every strike: take the big group now, or strike a small one below it and bring two groups together. Five beds of rock open with the level of the quarry and the number of rocks dug.

## People

- **Neighbours** are run by the computer and the game says so. There are 24, each with a trade that decides what stands on their farm.
- **Help**: three spots a day on every farm, free of energy.
- **Friendship** grows by one for each day with all three spots done. It raises the chance of a return visit.
- **Cheer** is the number of bonuses of the last 24 hours, up to 20. It raises the energy limit, the speed of rest, and the growth of crops.
- **Real friends** need no server: a postcard is a link with your farm in it. Open a friend's link to visit them, and send back a bonus the same way. One bonus per friend and day.

## Competition

- **League**: twelve farms, one week from Monday, five tiers. The first three move up, the last three move down. Rivals follow their own plan and never look at your score.
- **Guild**: neighbours of related trades with one goal a week. The members bring their part whatever happens, and the goal falls short by exactly one share, the player's. Nobody can lose in a guild.
- **Badges**: thirteen, with three steps each, for the long run.
- **Ranking of friends**: renown of the whole game, among the neighbours you helped and the friends whose postcards you keep.

## The caravan

A wagon stops on the road every eight hours with four bundles of materials. It is dear on purpose: digging and making stay the better way, but coins are never useless and a missing brick never stops a farm for a day.

## Time

A season lasts a real week and is the same for everybody. It changes growth, harvest and the quarry: winter slows the fields and brings a quarter more from the rock. Weather changes every four hours.

## What the game does not do

- No real money, no currency that looks like it, no ads, no paid shortcuts.
- No accounts, no trackers, no requests to other servers.
- No fake people. Computer-run farms are named as such.
- No timers that hurt, no streaks that break, no notifications.
- Nothing from other games: name, models, texts and numbers are our own. The surfaces of the models are CC0 photographs. Sound and music are recordings with a free licence, named in the game.

## Accessibility as a rule

Everything the map does can be done from a list (Build, My farm). Rocks can carry signs, not only colours. Motion can be turned off, text enlarged, the controls moved to the left hand. A new feature is not finished before it works that way too.
