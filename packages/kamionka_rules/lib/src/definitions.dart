/// Typed view of the balance tables in `data/balance/`.
library;

import 'dart:convert';

typedef Json = Map<String, dynamic>;

Map<String, int> readCounts(Object? json) => {
  for (final entry in ((json as Map?) ?? const {}).entries)
    entry.key as String: (entry.value as num).toInt(),
};

/// An item that can lie in the barn.
class ItemDef {
  ItemDef.fromJson(Json json)
    : id = json['id'] as String,
      group = json['group'] as String,
      price = json['price'] as int,
      level = json['level'] as int;

  final String id;
  final String group;
  final int price;
  final int level;

  /// Gems are kept in a box in the house and take no room in the barn.
  bool get takesRoom => group != 'gem';
}

/// A plant for the fields.
class CropDef {
  CropDef.fromJson(Json json)
    : id = json['id'] as String,
      level = json['level'] as int,
      cost = json['cost'] as int,
      yieldCount = json['yield'] as int,
      seconds = json['seconds'] as int,
      xp = json['xp'] as int;

  final String id;
  final int level;
  final int cost;
  final int yieldCount;
  final int seconds;
  final int xp;
}

/// One thing a workshop or an animal house can make.
class RecipeDef {
  RecipeDef.fromJson(Json json)
    : id = json['id'] as String,
      inputs = readCounts(json['inputs']),
      outputs = readCounts(json['outputs']),
      seconds = json['seconds'] as int,
      xp = json['xp'] as int,
      buildingLevel = json['buildingLevel'] as int;

  final String id;
  final Map<String, int> inputs;
  final Map<String, int> outputs;
  final int seconds;
  final int xp;
  final int buildingLevel;
}

/// Coins and items asked for something.
class Cost {
  const Cost(this.coins, this.items);

  Cost.fromJson(Json json)
    : coins = json['coins'] as int,
      items = readCounts(json['items']);

  final int coins;
  final Map<String, int> items;

  /// This cost grown by [factor], never below one of anything it asks for.
  Cost scaled(double factor) => Cost((coins * factor).round(), {
    for (final entry in items.entries)
      entry.key: (entry.value * factor).round().clamp(1, 1 << 30),
  });
}

/// Anything that stands on the map.
class BuildingDef {
  BuildingDef.fromJson(Json json)
    : id = json['id'] as String,
      kind = json['kind'] as String,
      size = json['size'] as int,
      level = json['level'] as int,
      limit = json['limit'] as int,
      cost = Cost.fromJson(json['cost'] as Json),
      growth = (json['growth'] as num).toDouble(),
      seconds = json['seconds'] as int,
      maxLevel = json['maxLevel'] as int,
      charm = json['charm'] as int,
      recipes = [
        for (final recipe in (json['recipes'] as List?) ?? const [])
          RecipeDef.fromJson(recipe as Json),
      ];

  final String id;
  final String kind;
  final int size;
  final int level;
  final int limit;
  final Cost cost;
  final double growth;
  final int seconds;
  final int maxLevel;
  final int charm;
  final List<RecipeDef> recipes;

  bool get isField => kind == 'field';
  bool get isWorkshop => kind == 'workshop';
  bool get isDecor => kind == 'decor';

  /// Standing from the first day, so it is never on the build list.
  bool get isGiven => const {'home', 'store', 'quarry', 'board'}.contains(kind);
}

/// A bed of rock in the quarry.
class LayerDef {
  LayerDef.fromJson(Json json)
    : id = json['id'] as String,
      quarryLevel = json['quarryLevel'] as int,
      dug = json['dug'] as int,
      xpPerTen = json['xpPerTen'] as int,
      weights = readCounts(json['weights']);

  final String id;
  final int quarryLevel;
  final int dug;
  final int xpPerTen;
  final Map<String, int> weights;
}

/// A farm run by the computer.
class NeighbourDef {
  NeighbourDef.fromJson(Json json)
    : id = json['id'] as String,
      name = json['name'] as String,
      trait = json['trait'] as String,
      pace = (json['pace'] as num).toDouble();

  final String id;
  final String name;
  final String trait;
  final double pace;
}

/// A task with a reward. Progress is a counter of the state, see
/// `GameEngine.statOf`.
class QuestDef {
  QuestDef.fromJson(Json json)
    : id = json['id'] as String,
      stat = json['stat'] as String,
      count = json['count'] as int,
      coins = json['coins'] as int,
      xp = json['xp'] as int,
      items = readCounts(json['items']);

  final String id;
  final String stat;
  final int count;
  final int coins;
  final int xp;
  final Map<String, int> items;
}

/// A badge with three steps, each for a higher value of one counter.
class BadgeDef {
  BadgeDef.fromJson(Json json)
    : id = json['id'] as String,
      stat = json['stat'] as String,
      sprite = json['sprite'] as String,
      steps = [for (final step in json['steps'] as List) step as int];

  final String id;
  final String stat;

  /// Name of the picture in the sheet of the interface.
  final String sprite;
  final List<int> steps;
}

/// A guild of neighbours with related trades.
class GuildDef {
  GuildDef.fromJson(Json json)
    : id = json['id'] as String,
      stat = json['stat'] as String,
      sprite = json['sprite'] as String,
      traits = [for (final trait in json['traits'] as List) trait as String],
      share = json['share'] as int,
      sharePerLevel = json['sharePerLevel'] as int;

  final String id;

  /// The counter that the guild works on.
  final String stat;
  final String sprite;
  final List<String> traits;

  /// What one farm is expected to give in a week, and more with every level.
  final int share;
  final int sharePerLevel;
}

/// A week of the year on the farm.
class SeasonDef {
  SeasonDef.fromJson(Json json)
    : id = json['id'] as String,
      growthPercent = json['growthPercent'] as int,
      yieldBonus = json['yieldBonus'] as int,
      quarryBonusPercent = json['quarryBonusPercent'] as int,
      weather = [for (final name in json['weather'] as List) name as String];

  final String id;
  final int growthPercent;
  final int yieldBonus;
  final int quarryBonusPercent;
  final List<String> weather;
}

/// Everything read from the balance tables.
class GameData {
  GameData._({
    required this.config,
    required this.items,
    required this.crops,
    required this.buildings,
    required this.rockIds,
    required this.board,
    required this.layers,
    required this.neighbours,
    required this.quests,
    required this.activeQuests,
    required this.badges,
    required this.badgeCoins,
    required this.badgeAgates,
    required this.guilds,
    required this.guildTable,
    required this.seasons,
    required this.calendar,
  });

  /// Reads the tables. [sources] maps a table name to its JSON text.
  factory GameData.fromSources(Map<String, String> sources) {
    Json table(String name) {
      final text = sources[name];
      if (text == null) {
        throw ArgumentError('Missing balance table: $name');
      }
      return jsonDecode(text) as Json;
    }

    List<Json> rows(Json json, String key) => [
      for (final row in json[key] as List) row as Json,
    ];

    final rocks = table('rocks');
    final quests = table('quests');
    final calendar = table('calendar');
    final badges = table('badges');
    final guilds = table('guilds');
    List<int> numbers(String key) => [
      for (final value in badges[key] as List) value as int,
    ];
    return GameData._(
      config: table('config'),
      items: {
        for (final row in rows(table('items'), 'items'))
          row['id'] as String: ItemDef.fromJson(row),
      },
      crops: {
        for (final row in rows(table('crops'), 'crops'))
          row['id'] as String: CropDef.fromJson(row),
      },
      buildings: {
        for (final row in rows(table('buildings'), 'buildings'))
          row['id'] as String: BuildingDef.fromJson(row),
      },
      rockIds: [for (final id in rocks['rocks'] as List) id as String],
      board: rocks['board'] as Json,
      layers: [for (final row in rows(rocks, 'layers')) LayerDef.fromJson(row)],
      neighbours: {
        for (final row in rows(table('neighbours'), 'neighbours'))
          row['id'] as String: NeighbourDef.fromJson(row),
      },
      quests: [
        for (final row in rows(quests, 'quests')) QuestDef.fromJson(row),
      ],
      activeQuests: quests['active'] as int,
      badges: [
        for (final row in rows(badges, 'badges')) BadgeDef.fromJson(row),
      ],
      badgeCoins: numbers('coins'),
      badgeAgates: numbers('agate'),
      guilds: [
        for (final row in rows(guilds, 'guilds')) GuildDef.fromJson(row),
      ],
      guildTable: guilds,
      seasons: [
        for (final row in rows(calendar, 'seasons')) SeasonDef.fromJson(row),
      ],
      calendar: calendar,
    );
  }

  final Json config;
  final Map<String, ItemDef> items;
  final Map<String, CropDef> crops;
  final Map<String, BuildingDef> buildings;
  final List<String> rockIds;
  final Json board;
  final List<LayerDef> layers;
  final Map<String, NeighbourDef> neighbours;
  final List<QuestDef> quests;
  final int activeQuests;
  final List<BadgeDef> badges;

  /// Rewards for the first, second and third step of a badge.
  final List<int> badgeCoins;
  final List<int> badgeAgates;
  final List<GuildDef> guilds;
  final Json guildTable;
  final List<SeasonDef> seasons;
  final Json calendar;

  /// A number of the config table, for example `number('energy', 'base')`.
  num number(String section, String key) =>
      (config[section] as Json)[key] as num;

  int whole(String section, String key) => number(section, key).toInt();

  /// A number of the guilds table.
  int guildWhole(String key) => guildTable[key] as int;

  GuildDef? guildById(String id) =>
      guilds.where((guild) => guild.id == id).firstOrNull;

  int get mapSize => whole('map', 'size');
  int get plotSize => whole('map', 'plotSize');
  int get quarryPlot => whole('map', 'quarryPlot');
  int get plotsPerSide => mapSize ~/ plotSize;

  /// The plot under tile ([x], [y]).
  int plotAt(int x, int y) => (y ~/ plotSize) * plotsPerSide + x ~/ plotSize;

  ItemDef item(String id) => items[id]!;
  BuildingDef building(String id) => buildings[id]!;

  /// The recipe [id] of building [def].
  RecipeDef recipe(String def, String id) =>
      building(def).recipes.firstWhere((recipe) => recipe.id == id);
}
