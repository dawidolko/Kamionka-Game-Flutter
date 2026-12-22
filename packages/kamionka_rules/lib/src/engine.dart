/// The rules engine: every change of a [GameState] goes through here.
///
/// The parts split the rules by subject; all of them share the private helpers
/// of [GameEngine]. Actions return an [Outcome] and never throw for something
/// a player can do.
library;

import 'dart:math' as math;

import 'bot_farm.dart';
import 'calendar.dart';
import 'definitions.dart';
import 'events.dart';
import 'postcard.dart';
import 'quarry_board.dart';
import 'rng.dart';
import 'state.dart';

part 'engine/building_rules.dart';
part 'engine/caravan_rules.dart';
part 'engine/field_rules.dart';
part 'engine/guild_rules.dart';
part 'engine/league_rules.dart';
part 'engine/neighbour_rules.dart';
part 'engine/order_rules.dart';
part 'engine/quarry_rules.dart';
part 'engine/quest_rules.dart';
part 'engine/time_rules.dart';
part 'engine/workshop_rules.dart';

class GameEngine {
  GameEngine(this.data, this.state) : calendar = FarmCalendar(data);

  /// Starts a new farm.
  factory GameEngine.newGame(
    GameData data, {
    required int seed,
    required String farmName,
    required int now,
  }) {
    final start = data.config['start'] as Json;
    final calendar = FarmCalendar(data);
    final state = GameState(
      farmName: farmName,
      farmId: hash32('farm-$seed-$now').toRadixString(36),
      rng: seed,
      createdAt: now,
      lastTick: now,
      coins: start['coins'] as int,
      energy: data.whole('energy', 'base'),
      energyAt: now,
      items: readCounts(start['items']),
      plots: [for (final plot in start['plots'] as List) plot as int],
      leagueWeek: calendar.weekOf(now),
    );
    for (final row in start['placed'] as List) {
      final json = row as Json;
      state.placed.add(
        Placed(
          id: state.nextId++,
          def: json['def'] as String,
          x: json['x'] as int,
          y: json['y'] as int,
        ),
      );
    }
    state.placed.add(Placed(id: state.nextId++, def: 'quarry', x: 0, y: 0));
    final engine = GameEngine(data, state);
    engine._withRng((rng) => QuarryBoard(data, state.face, rng).fill(0));
    while (state.orders.length < engine.orderSlots) {
      engine._addOrder();
    }
    return engine;
  }

  final GameData data;
  final GameState state;
  final FarmCalendar calendar;
  final List<GameEvent> _events = [];

  int get houseLevel => state.firstOf('house')?.level ?? 1;
  int get barnLevel => state.firstOf('barn')?.level ?? 1;
  int get quarryLevel => state.firstOf('quarry')?.level ?? 1;

  /// How much the visitors help: the number of bonuses that still work.
  int get cheer => math.min(state.bonuses.length, data.whole('cheer', 'max'));

  int get energyCap =>
      data.whole('energy', 'base') +
      (houseLevel - 1) * data.whole('energy', 'perHouseLevel') +
      cheer * data.whole('cheer', 'capPerPoint');

  /// Time in which one point of energy comes back.
  int get energyPointMs =>
      data.whole('energy', 'secondsPerPoint') *
      msPerSecond *
      100 ~/
      (100 + cheer * data.whole('cheer', 'regenPercentPerPoint'));

  int get storageCap =>
      data.whole('storage', 'base') +
      barnLevel * data.whole('storage', 'perBarnLevel');

  int get storageUsed {
    var used = 0;
    for (final entry in state.items.entries) {
      if (data.item(entry.key).takesRoom) {
        used += entry.value;
      }
    }
    return used;
  }

  /// Sum of the charm of all decorations.
  int get charm {
    var sum = 0;
    for (final entry in state.placed) {
      sum += data.building(entry.def).charm;
    }
    return sum;
  }

  /// Experience needed to leave [level].
  int xpToLeave(int level) =>
      (data.number('level', 'xpBase') *
              math.pow(level, data.number('level', 'xpPower')))
          .round();

  T _withRng<T>(T Function(Rng) body) {
    final rng = Rng(state.rng);
    final result = body(rng);
    state.rng = rng.state;
    return result;
  }

  void _emit(GameEvent event) => _events.add(event);

  Outcome _done() {
    final events = List<GameEvent>.of(_events);
    _events.clear();
    return Outcome.ok(events);
  }

  void _count(String key, [int amount = 1]) {
    state.stats[key] = state.stat(key) + amount;
  }

  void _earn(int coins) {
    if (coins <= 0) {
      return;
    }
    state.coins += coins;
    _count('earned', coins);
    _emit(GameEvent(GameEventType.coins, amount: coins));
  }

  /// Puts [items] into the barn. What does not fit goes to a passing merchant
  /// for a part of its price, so a full barn never blocks the game.
  void _store(Map<String, int> items, {int? target}) {
    final stored = <String, int>{};
    var overflowCoins = 0.0;
    var overflowCount = 0;
    var room = math.max(0, storageCap - storageUsed);
    for (final entry in items.entries) {
      if (entry.value <= 0) {
        continue;
      }
      final def = data.item(entry.key);
      final fits = def.takesRoom ? math.min(room, entry.value) : entry.value;
      if (def.takesRoom) {
        room -= fits;
      }
      if (fits > 0) {
        state.items[entry.key] = state.count(entry.key) + fits;
        stored[entry.key] = fits;
      }
      final rest = entry.value - fits;
      overflowCount += rest;
      overflowCoins +=
          rest * def.price * data.number('storage', 'overflowPrice');
    }
    if (stored.isNotEmpty) {
      _emit(GameEvent(GameEventType.items, items: stored, target: target));
    }
    if (overflowCount > 0) {
      state.coins += overflowCoins.floor();
      _emit(
        GameEvent(
          GameEventType.overflowSold,
          id: '$overflowCount',
          amount: overflowCoins.floor(),
        ),
      );
    }
  }

  bool _has(Map<String, int> items) =>
      items.entries.every((entry) => state.count(entry.key) >= entry.value);

  void _take(Map<String, int> items) {
    for (final entry in items.entries) {
      final left = state.count(entry.key) - entry.value;
      if (left > 0) {
        state.items[entry.key] = left;
      } else {
        state.items.remove(entry.key);
      }
    }
  }

  /// Why [cost] cannot be paid, or null.
  Problem? problemWith(Cost cost) {
    if (state.coins < cost.coins) {
      return Problem.noCoins;
    }
    return _has(cost.items) ? null : Problem.noItems;
  }

  void _pay(Cost cost) {
    state.coins -= cost.coins;
    _take(cost.items);
  }

  void _gainXp(int amount) {
    if (amount <= 0) {
      return;
    }
    _emit(GameEvent(GameEventType.xp, amount: amount));
    state.xp += amount;
    while (state.level < data.whole('level', 'max') &&
        state.xp >= xpToLeave(state.level)) {
      state.xp -= xpToLeave(state.level);
      state.level++;
      final coins = state.level * data.whole('level', 'coinsPerLevel');
      state.coins += coins;
      state.energy += data.whole('energy', 'levelUpRefill');
      _emit(GameEvent(GameEventType.levelUp, amount: state.level));
      _emit(GameEvent(GameEventType.coins, amount: coins));
      _store({'rubble': state.level * data.whole('level', 'rubblePerLevel')});
    }
  }

  void _gainPoints(int points) {
    if (points > 0) {
      state.leaguePoints += points;
      _count('renown', points);
    }
  }

  int _pointsFor(String action) =>
      ((data.config['league'] as Json)['points'] as Json)[action] as int;

  /// Pieces of [item] the market still buys at the full price today.
  int fullPriceLeft(String item, int now) {
    final sold = state.marketDay == calendar.dayOf(now)
        ? state.soldToday[item] ?? 0
        : 0;
    return math.max(0, data.whole('market', 'fullPriceCount') - sold);
  }

  /// Coins for [amount] of [item] today.
  int saleValue(String item, int amount, int now) {
    final full = math.min(amount, fullPriceLeft(item, now));
    final price = data.item(item).price;
    return full * price +
        ((amount - full) * price * data.number('market', 'laterPrice')).floor();
  }

  /// Sells [amount] of [item]. The market pays less when it has bought a lot
  /// of the same thing on one day.
  Outcome sell(String item, int amount, int now) {
    if (amount <= 0 || state.count(item) < amount) {
      return const Outcome.refused(Problem.noItems);
    }
    final value = saleValue(item, amount, now);
    final today = calendar.dayOf(now);
    if (state.marketDay != today) {
      state
        ..marketDay = today
        ..soldToday.clear();
    }
    state.soldToday[item] = (state.soldToday[item] ?? 0) + amount;
    _take({item: amount});
    _count('sold', amount);
    _earn(value);
    return _done();
  }

  /// Changes the name on the gate.
  Outcome rename(String name) {
    final clean = name.trim();
    if (clean.isEmpty) {
      return const Outcome.refused(Problem.notFound);
    }
    state.farmName = clean.length > 24 ? clean.substring(0, 24) : clean;
    return _done();
  }
}
