/* The saved game: plain data with JSON in and out. Rules live in the engine.
   level: Finished level; 0 while the first construction runs.
   buildEnd: When the running construction ends, 0 when nothing is being built.
   nextOrderAt: When the next order arrives, 0 when the board is full.
   soldToday: Pieces of every item the market has bought on [marketDay].
   guildLevel: The level of the farm when the week of the guild began.
   guildStart: Value of the counter of the guild when the week began. */
library;

import 'dart:convert';

import 'definitions.dart';

const int saveVersion = 1;

Json migrateSave(Json json) {
  final version = json['version'] as int? ?? 0;
  if (version > saveVersion) {
    throw const FormatException('The save comes from a newer game.');
  }
  return {...json, 'version': saveVersion};
}

class Job {
  Job({required this.recipe, required this.start, required this.end});

  Job.fromJson(Json json)
    : recipe = json['recipe'] as String,
      start = json['start'] as int,
      end = json['end'] as int;

  final String recipe;
  int start;
  int end;

  Json toJson() => {'recipe': recipe, 'start': start, 'end': end};
}

class Placed {
  Placed({
    required this.id,
    required this.def,
    required this.x,
    required this.y,
    this.level = 1,
    this.buildStart = 0,
    this.buildEnd = 0,
    this.crop,
    this.plantedAt = 0,
    this.readyAt = 0,
    this.watered = false,
    List<Job>? jobs,
  }) : jobs = jobs ?? [];

  factory Placed.fromJson(Json json) => Placed(
    id: json['id'] as int,
    def: json['def'] as String,
    x: json['x'] as int,
    y: json['y'] as int,
    level: json['level'] as int? ?? 1,
    buildStart: json['buildStart'] as int? ?? 0,
    buildEnd: json['buildEnd'] as int? ?? 0,
    crop: json['crop'] as String?,
    plantedAt: json['plantedAt'] as int? ?? 0,
    readyAt: json['readyAt'] as int? ?? 0,
    watered: json['watered'] as bool? ?? false,
    jobs: [
      for (final job in (json['jobs'] as List?) ?? const [])
        Job.fromJson(job as Json),
    ],
  );

  final int id;
  final String def;
  int x;
  int y;

  int level;
  int buildStart;

  int buildEnd;
  String? crop;
  int plantedAt;
  int readyAt;
  bool watered;
  final List<Job> jobs;

  bool get isBuilding => buildEnd > 0;

  Json toJson() => {
    'id': id,
    'def': def,
    'x': x,
    'y': y,
    'level': level,
    if (buildEnd > 0) 'buildStart': buildStart,
    if (buildEnd > 0) 'buildEnd': buildEnd,
    if (crop != null) 'crop': crop,
    if (crop != null) 'plantedAt': plantedAt,
    if (crop != null) 'readyAt': readyAt,
    if (watered) 'watered': true,
    if (jobs.isNotEmpty) 'jobs': [for (final job in jobs) job.toJson()],
  };
}

class Order {
  Order({
    required this.id,
    required this.from,
    required this.wants,
    required this.coins,
    required this.xp,
  });

  Order.fromJson(Json json)
    : id = json['id'] as int,
      from = json['from'] as String,
      wants = readCounts(json['wants']),
      coins = json['coins'] as int,
      xp = json['xp'] as int;

  final int id;
  final String from;
  final Map<String, int> wants;
  final int coins;
  final int xp;

  Json toJson() => {
    'id': id,
    'from': from,
    'wants': wants,
    'coins': coins,
    'xp': xp,
  };
}

class Bonus {
  Bonus({required this.from, required this.kind, required this.at});

  Bonus.fromJson(Json json)
    : from = json['from'] as String,
      kind = json['kind'] as String,
      at = json['at'] as int;

  final String from;

  final String kind;
  final int at;

  Json toJson() => {'from': from, 'kind': kind, 'at': at};
}

class Friendship {
  Friendship({
    this.level = 0,
    this.helpDay = 0,
    this.helps = 0,
    List<int>? spots,
  }) : spots = spots ?? [];

  Friendship.fromJson(Json json)
    : level = json['level'] as int,
      helpDay = json['helpDay'] as int,
      helps = json['helps'] as int,
      spots = [for (final spot in json['spots'] as List) spot as int];

  int level;
  int helpDay;
  int helps;

  List<int> spots;

  Json toJson() => {
    'level': level,
    'helpDay': helpDay,
    'helps': helps,
    'spots': spots,
  };
}

class QuarryFace {
  QuarryFace({
    this.layer = 0,
    this.width = 0,
    this.height = 0,
    List<String>? cells,
  }) : cells = cells ?? [];

  QuarryFace.fromJson(Json json)
    : layer = json['layer'] as int,
      width = json['width'] as int,
      height = json['height'] as int,
      cells = [for (final cell in json['cells'] as List) cell as String];

  int layer;
  int width;
  int height;

  List<String> cells;

  Json toJson() => {
    'layer': layer,
    'width': width,
    'height': height,
    'cells': cells,
  };
}

class GameState {
  GameState({
    required this.farmName,
    required this.farmId,
    required this.rng,
    required this.createdAt,
    required this.lastTick,
    required this.coins,
    required this.energy,
    required this.energyAt,
    this.xp = 0,
    this.level = 1,
    this.nextId = 1,
    this.leagueWeek = 0,
    this.leagueTier = 0,
    this.leaguePoints = 0,
    this.nextOrderAt = 0,
    Map<String, int>? items,
    List<Placed>? placed,
    List<int>? plots,
    QuarryFace? face,
    List<Order>? orders,
    Map<String, int>? stats,
    List<String>? questsDone,
    List<Bonus>? bonuses,
    Map<String, Friendship>? friends,
    List<Bonus>? log,
    List<Json>? postcards,
    List<String>? usedCodes,
    Map<String, int>? badges,
    this.marketDay = 0,
    Map<String, int>? soldToday,
    this.caravanVisit = 0,
    this.caravanFor = 0,
    List<int>? caravanBought,
    List<Json>? leagueLog,
    this.guild = '',
    this.guildWeek = 0,
    this.guildLevel = 0,
    this.guildStart = 0,
    this.guildPaid = false,
  }) : items = items ?? {},
       placed = placed ?? [],
       plots = plots ?? [],
       face = face ?? QuarryFace(),
       orders = orders ?? [],
       stats = stats ?? {},
       questsDone = questsDone ?? [],
       bonuses = bonuses ?? [],
       friends = friends ?? {},
       log = log ?? [],
       postcards = postcards ?? [],
       usedCodes = usedCodes ?? [],
       badges = badges ?? {},
       soldToday = soldToday ?? {},
       caravanBought = caravanBought ?? [],
       leagueLog = leagueLog ?? [];

  factory GameState.fromJson(Json source) {
    final json = migrateSave(source);
    List<T> rows<T>(String key, T Function(Json) read) => [
      for (final row in (json[key] as List?) ?? const []) read(row as Json),
    ];
    return GameState(
      farmName: json['farmName'] as String,
      farmId: json['farmId'] as String,
      rng: json['rng'] as int,
      createdAt: json['createdAt'] as int,
      lastTick: json['lastTick'] as int,
      coins: json['coins'] as int,
      energy: json['energy'] as int,
      energyAt: json['energyAt'] as int,
      xp: json['xp'] as int,
      level: json['level'] as int,
      nextId: json['nextId'] as int,
      leagueWeek: json['leagueWeek'] as int,
      leagueTier: json['leagueTier'] as int,
      leaguePoints: json['leaguePoints'] as int,
      nextOrderAt: json['nextOrderAt'] as int,
      items: readCounts(json['items']),
      placed: rows('placed', Placed.fromJson),
      plots: [for (final plot in json['plots'] as List) plot as int],
      face: QuarryFace.fromJson(json['face'] as Json),
      orders: rows('orders', Order.fromJson),
      stats: readCounts(json['stats']),
      questsDone: [for (final id in json['questsDone'] as List) id as String],
      bonuses: rows('bonuses', Bonus.fromJson),
      friends: {
        for (final entry in (json['friends'] as Map).entries)
          entry.key as String: Friendship.fromJson(entry.value as Json),
      },
      log: rows('log', Bonus.fromJson),
      postcards: rows('postcards', (row) => row),
      usedCodes: [
        for (final code in (json['usedCodes'] as List?) ?? const [])
          code as String,
      ],
      badges: readCounts(json['badges']),
      marketDay: json['marketDay'] as int? ?? 0,
      soldToday: readCounts(json['soldToday']),
      caravanVisit: json['caravanVisit'] as int? ?? 0,
      caravanFor: json['caravanFor'] as int? ?? 0,
      caravanBought: [
        for (final index in (json['caravanBought'] as List?) ?? const [])
          index as int,
      ],
      leagueLog: rows('leagueLog', (row) => row),
      guild: json['guild'] as String? ?? '',
      guildWeek: json['guildWeek'] as int? ?? 0,
      guildLevel: json['guildLevel'] as int? ?? 0,
      guildStart: json['guildStart'] as int? ?? 0,
      guildPaid: json['guildPaid'] as bool? ?? false,
    );
  }

  factory GameState.decode(String text) =>
      GameState.fromJson(jsonDecode(text) as Json);

  String farmName;
  final String farmId;

  int rng;
  final int createdAt;
  int lastTick;
  int coins;
  int energy;

  int energyAt;

  int xp;
  int level;
  int nextId;
  int leagueWeek;
  int leagueTier;
  int leaguePoints;

  int nextOrderAt;
  final Map<String, int> items;
  final List<Placed> placed;
  final List<int> plots;
  final QuarryFace face;
  final List<Order> orders;
  final Map<String, int> stats;
  final List<String> questsDone;

  final List<Bonus> bonuses;
  final Map<String, Friendship> friends;

  final List<Bonus> log;

  final List<Json> postcards;
  final List<String> usedCodes;

  final Map<String, int> badges;

  int marketDay;

  final Map<String, int> soldToday;

  int caravanVisit;

  int caravanFor;

  final List<int> caravanBought;

  final List<Json> leagueLog;

  String guild;
  int guildWeek;

  int guildLevel;

  int guildStart;

  bool guildPaid;

  int count(String item) => items[item] ?? 0;

  int stat(String key) => stats[key] ?? 0;

  Placed? byId(int id) {
    for (final entry in placed) {
      if (entry.id == id) {
        return entry;
      }
    }
    return null;
  }

  Placed? firstOf(String def) {
    for (final entry in placed) {
      if (entry.def == def) {
        return entry;
      }
    }
    return null;
  }

  Json toJson() => {
    'version': saveVersion,
    'farmName': farmName,
    'farmId': farmId,
    'rng': rng,
    'createdAt': createdAt,
    'lastTick': lastTick,
    'coins': coins,
    'energy': energy,
    'energyAt': energyAt,
    'xp': xp,
    'level': level,
    'nextId': nextId,
    'leagueWeek': leagueWeek,
    'leagueTier': leagueTier,
    'leaguePoints': leaguePoints,
    'nextOrderAt': nextOrderAt,
    'items': items,
    'placed': [for (final entry in placed) entry.toJson()],
    'plots': plots,
    'face': face.toJson(),
    'orders': [for (final order in orders) order.toJson()],
    'stats': stats,
    'questsDone': questsDone,
    'bonuses': [for (final bonus in bonuses) bonus.toJson()],
    'friends': {
      for (final entry in friends.entries) entry.key: entry.value.toJson(),
    },
    'log': [for (final bonus in log) bonus.toJson()],
    'postcards': postcards,
    'usedCodes': usedCodes,
    'badges': badges,
    'marketDay': marketDay,
    'soldToday': soldToday,
    'caravanVisit': caravanVisit,
    'caravanFor': caravanFor,
    'caravanBought': caravanBought,
    'leagueLog': leagueLog,
    'guild': guild,
    'guildWeek': guildWeek,
    'guildLevel': guildLevel,
    'guildStart': guildStart,
    'guildPaid': guildPaid,
  };

  String encode() => jsonEncode(toJson());
}
