/* Names of the balance tables shipped in `data/balance/`. The tables are plain JSON so the game, the tests and
   the Node simulator all read the same numbers. This package holds no logic.
   balanceTables: Every table, without the `.json` ending. */
library;

const String balanceAssetFolder = 'packages/kamionka_data/balance';

const List<String> balanceTables = [
  'config',
  'items',
  'crops',
  'buildings',
  'rocks',
  'neighbours',
  'quests',
  'badges',
  'guilds',
  'calendar',
];
