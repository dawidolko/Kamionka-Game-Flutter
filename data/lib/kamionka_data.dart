/// Names of the balance tables shipped in `data/balance/`.
///
/// The tables are plain JSON so the game, the tests and the Node simulator all
/// read the same numbers. This package holds no logic.
library;

/// Asset folder of the tables as seen from the Flutter app.
const String balanceAssetFolder = 'packages/kamionka_data/balance';

/// Every table, without the `.json` ending.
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
