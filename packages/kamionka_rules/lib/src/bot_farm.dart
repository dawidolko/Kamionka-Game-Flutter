/// Farms of the computer-run neighbours, grown from their name alone.
library;

import 'definitions.dart';
import 'rng.dart';
import 'state.dart';

/// Level of a computer-run farm.
int botLevel(NeighbourDef neighbour) =>
    (2 + neighbour.pace * 9 + hash32('level-${neighbour.id}') % 4).round();

const Map<String, List<String>> _workshopsByTrait = {
  'gardener': ['cutter', 'coop', 'mill', 'apiary'],
  'miller': ['mill', 'cutter', 'bakery', 'coop'],
  'weaver': ['weaver', 'fold', 'cutter', 'kiln'],
  'quarrier': ['cutter', 'kiln', 'smithy', 'coop'],
  'beekeeper': ['apiary', 'coop', 'weaver', 'cutter'],
  'woodman': ['cutter', 'goats', 'coop', 'mill'],
  'baker': ['bakery', 'mill', 'coop', 'kiln'],
  'shepherd': ['fold', 'goats', 'dairy', 'weaver'],
  'smith': ['smithy', 'kiln', 'cutter', 'goats'],
};

/// A farm to look at: land and what stands on it.
class FarmView {
  const FarmView({
    required this.id,
    required this.name,
    required this.level,
    required this.plots,
    required this.placed,
    required this.spots,
  });

  final String id;
  final String name;
  final int level;
  final List<int> plots;
  final List<Placed> placed;

  /// Ids of the things where a visitor can help.
  final List<int> spots;

  /// Things worth helping with today, chosen from fields and buildings.
  static List<int> pickSpots(
    List<Placed> placed,
    GameData data,
    String key,
    int count,
  ) {
    final rng = Rng.of('spots-$key');
    final pool = [
      for (final entry in placed)
        if (!data.building(entry.def).isDecor && entry.def != 'quarry')
          entry.id,
    ];
    final spots = <int>[];
    while (spots.length < count && pool.isNotEmpty) {
      spots.add(pool.removeAt(rng.below(pool.length)));
    }
    return spots;
  }
}

/// Lays out the farm of [neighbour] as it looks on [day].
FarmView botFarm(NeighbourDef neighbour, GameData data, int day) {
  final rng = Rng.of('farm-${neighbour.id}');
  final level = botLevel(neighbour);
  const order = [1, 3, 5, 7, 2, 6, 8];
  final plots = [4, ...order.take(level ~/ 4)];
  final placed = <Placed>[];
  var nextId = 1;

  bool free(int x, int y, int size) {
    for (var dy = 0; dy < size; dy++) {
      for (var dx = 0; dx < size; dx++) {
        final tx = x + dx;
        final ty = y + dy;
        if (tx >= data.mapSize ||
            ty >= data.mapSize ||
            !plots.contains(data.plotAt(tx, ty))) {
          return false;
        }
      }
    }
    return placed.every((entry) {
      final other = data.building(entry.def).size;
      return x >= entry.x + other ||
          entry.x >= x + size ||
          y >= entry.y + other ||
          entry.y >= y + size;
    });
  }

  bool put(String def, int x, int y, {int level = 1, String? crop}) {
    if (!free(x, y, data.building(def).size)) {
      return false;
    }
    placed.add(
      Placed(id: nextId++, def: def, x: x, y: y, level: level, crop: crop),
    );
    return true;
  }

  void scatter(String def, {int step = 1, int level = 1, String? crop}) {
    for (var attempt = 0; attempt < 60; attempt++) {
      final plot = rng.pick(plots);
      final side = data.plotSize ~/ step;
      final x = (plot % data.plotsPerSide) * data.plotSize;
      final y = (plot ~/ data.plotsPerSide) * data.plotSize;
      if (put(
        def,
        x + rng.below(side) * step,
        y + rng.below(side) * step,
        level: level,
        crop: crop,
      )) {
        return;
      }
    }
  }

  put('house', 10, 8, level: 1 + level ~/ 3);
  put('barn', 12, 8, level: 1 + level ~/ 4);
  put('board', 8, 10);
  for (final id in _workshopsByTrait[neighbour.trait]!) {
    if (data.building(id).level <= level) {
      scatter(id, step: 2, level: 1 + rng.below(4));
    }
  }
  final crops = [
    for (final crop in data.crops.values)
      if (crop.level <= level) crop.id,
  ];
  final daily = Rng.of('crops-${neighbour.id}-$day');
  for (var i = 0; i < 3 + level ~/ 2; i++) {
    scatter('field', step: 2, crop: daily.pick(crops));
  }
  final decor = [
    for (final def in data.buildings.values)
      if (def.isDecor && def.level <= level && def.id != 'path') def.id,
  ];
  for (var i = 0; i < 4 + level; i++) {
    scatter(rng.pick(decor));
  }
  return FarmView(
    id: neighbour.id,
    name: neighbour.name,
    level: level,
    plots: plots,
    placed: placed,
    spots: FarmView.pickSpots(
      placed,
      data,
      '${neighbour.id}-$day',
      data.whole('visits', 'helpsPerNeighbour'),
    ),
  );
}
