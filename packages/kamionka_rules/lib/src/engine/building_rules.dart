part of '../engine.dart';

/// Land, construction, upgrades and moving things around.
extension BuildingRules on GameEngine {
  /// How many of [def] may stand on the farm now.
  int limitOf(BuildingDef def) => def.isField
      ? math.min(
          data.whole('fields', 'max'),
          data.whole('fields', 'base') +
              state.level * data.whole('fields', 'perLevel'),
        )
      : def.limit;

  int ownedOf(String def) =>
      state.placed.where((entry) => entry.def == def).length;

  /// Price of putting up a new [def]. Every next field costs more.
  Cost buildCost(BuildingDef def) => def.isField
      ? def.cost.scaled(
          math.pow(def.growth, math.max(0, ownedOf(def.id) - 2)).toDouble(),
        )
      : def.cost;

  /// Price of raising [entry] by one level.
  Cost upgradeCost(Placed entry) {
    final def = data.building(entry.def);
    final steps = def.isGiven ? entry.level - 1 : entry.level;
    final coins = (def.cost.coins * math.pow(def.growth, steps)).round();
    // Materials grow slower than the price, because they are carried and made
    // piece by piece.
    final more = math.pow(data.number('upgrades', 'itemGrowth'), steps);
    final items = {
      for (final item in def.cost.items.entries)
        item.key: (item.value * more).round(),
    };
    for (final row in (data.config['upgrades'] as Json)['extras'] as List) {
      final extra = row as Json;
      final from = extra['from'] as int;
      if (entry.level >= from) {
        final item = extra['item'] as String;
        final count =
            (extra['count'] as int) * math.pow(1.5, entry.level - from);
        items[item] = math.max(items[item] ?? 0, count.round());
      }
    }
    return Cost(coins, items);
  }

  int upgradeSeconds(Placed entry) {
    final def = data.building(entry.def);
    final growth = data.number('upgrades', 'secondsGrowth');
    return (math.max(15, def.seconds) *
            math.pow(growth, math.min(entry.level, 9)))
        .round();
  }

  /// Player level needed for the next level of [entry].
  int upgradeLevelNeeded(Placed entry) {
    final def = data.building(entry.def);
    return def.isGiven ? entry.level + 1 : def.level + entry.level;
  }

  /// True when [def] can stand with its back corner on ([x], [y]).
  bool canPlace(BuildingDef def, int x, int y, {int? ignoring}) {
    for (var dy = 0; dy < def.size; dy++) {
      for (var dx = 0; dx < def.size; dx++) {
        final tx = x + dx;
        final ty = y + dy;
        if (tx < 0 || ty < 0 || tx >= data.mapSize || ty >= data.mapSize) {
          return false;
        }
        final plot = data.plotAt(tx, ty);
        if (plot == data.quarryPlot || !state.plots.contains(plot)) {
          return false;
        }
      }
    }
    for (final entry in state.placed) {
      if (entry.id == ignoring || entry.def == 'quarry') {
        continue;
      }
      final size = data.building(entry.def).size;
      if (x < entry.x + size &&
          entry.x < x + def.size &&
          y < entry.y + size &&
          entry.y < y + def.size) {
        return false;
      }
    }
    return true;
  }

  /// Why [def] cannot be built, apart from the place. Null when it can.
  Problem? buildProblem(BuildingDef def) {
    if (def.isGiven) {
      return Problem.limitReached;
    }
    if (state.level < def.level) {
      return Problem.levelTooLow;
    }
    if (ownedOf(def.id) >= limitOf(def)) {
      return Problem.limitReached;
    }
    return problemWith(buildCost(def));
  }

  Outcome build(String id, int x, int y, int now) {
    final def = data.buildings[id];
    if (def == null) {
      return const Outcome.refused(Problem.notFound);
    }
    final problem = buildProblem(def);
    if (problem != null) {
      return Outcome.refused(problem);
    }
    if (!canPlace(def, x, y)) {
      return const Outcome.refused(Problem.noRoom);
    }
    _pay(buildCost(def));
    final entry = Placed(
      id: state.nextId++,
      def: id,
      x: x,
      y: y,
      level: 0,
      buildStart: now,
      buildEnd: now + def.seconds * msPerSecond,
    );
    state.placed.add(entry);
    _emit(GameEvent(GameEventType.placed, id: id, target: entry.id));
    if (def.seconds == 0) {
      entry
        ..level = 1
        ..buildEnd = 0
        ..buildStart = 0;
      _count('built.$id');
      _gainXp(def.isField ? 3 : 1 + def.charm ~/ 3);
    }
    return _done();
  }

  Outcome upgrade(int id, int now) {
    final entry = state.byId(id);
    if (entry == null) {
      return const Outcome.refused(Problem.notFound);
    }
    final def = data.building(entry.def);
    if (entry.isBuilding) {
      return const Outcome.refused(Problem.busy);
    }
    if (entry.level >= def.maxLevel) {
      return const Outcome.refused(Problem.maxLevel);
    }
    if (state.level < upgradeLevelNeeded(entry)) {
      return const Outcome.refused(Problem.levelTooLow);
    }
    final cost = upgradeCost(entry);
    final problem = problemWith(cost);
    if (problem != null) {
      return Outcome.refused(problem);
    }
    _pay(cost);
    entry
      ..buildStart = now
      ..buildEnd = now + upgradeSeconds(entry) * msPerSecond;
    _emit(GameEvent(GameEventType.placed, id: entry.def, target: id));
    return _done();
  }

  /// Lends a hand on a building site: energy for time.
  Outcome helpConstruction(int id, int now) {
    final entry = state.byId(id);
    if (entry == null || !entry.isBuilding) {
      return const Outcome.refused(Problem.notFound);
    }
    if (!_spendEnergy(data.whole('construction', 'helpEnergy'), now)) {
      return const Outcome.refused(Problem.noEnergy);
    }
    final whole = entry.buildEnd - entry.buildStart;
    final cut = math.max(
      whole * data.whole('construction', 'helpPercent') ~/ 100,
      data.whole('construction', 'helpSecondsMin') * msPerSecond,
    );
    entry.buildEnd = math.max(now, entry.buildEnd - cut);
    _count('hammer');
    if (entry.buildEnd <= now) {
      _finishConstruction(entry);
    }
    return _done();
  }

  Outcome move(int id, int x, int y) {
    final entry = state.byId(id);
    if (entry == null || entry.def == 'quarry') {
      return const Outcome.refused(Problem.notFound);
    }
    if (!canPlace(data.building(entry.def), x, y, ignoring: id)) {
      return const Outcome.refused(Problem.noRoom);
    }
    entry
      ..x = x
      ..y = y;
    _emit(GameEvent(GameEventType.placed, id: entry.def, target: id));
    return _done();
  }

  /// Takes a decoration or an empty field away and gives half of the coins.
  Outcome remove(int id) {
    final entry = state.byId(id);
    if (entry == null) {
      return const Outcome.refused(Problem.notFound);
    }
    final def = data.building(entry.def);
    if (!(def.isDecor || def.isField) || entry.crop != null) {
      return const Outcome.refused(Problem.busy);
    }
    state.placed.remove(entry);
    final coins = def.cost.coins ~/ 2;
    if (coins > 0) {
      state.coins += coins;
      _emit(GameEvent(GameEventType.coins, amount: coins));
    }
    return _done();
  }

  int get plotsBought => state.plots.length - 1;

  /// Price and level of the next plot, or null when all land is owned.
  ({Cost cost, int level})? get nextPlot {
    final rows = data.config['plots'] as List;
    if (plotsBought >= rows.length) {
      return null;
    }
    final row = rows[plotsBought] as Json;
    return (
      cost: Cost(row['coins'] as int, {'block': row['block'] as int}),
      level: row['level'] as int,
    );
  }

  Outcome buyPlot(int plot) {
    final offer = nextPlot;
    final plots = data.plotsPerSide * data.plotsPerSide;
    if (offer == null || plot < 0 || plot >= plots) {
      return const Outcome.refused(Problem.notFound);
    }
    if (plot == data.quarryPlot || state.plots.contains(plot)) {
      return const Outcome.refused(Problem.alreadyDone);
    }
    if (state.level < offer.level) {
      return const Outcome.refused(Problem.levelTooLow);
    }
    final problem = problemWith(offer.cost);
    if (problem != null) {
      return Outcome.refused(problem);
    }
    _pay(offer.cost);
    state.plots.add(plot);
    _gainXp(20 * plotsBought);
    _emit(GameEvent(GameEventType.placed, id: 'plot', amount: plot));
    return _done();
  }
}
