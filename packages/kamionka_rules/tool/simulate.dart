/// Plays the first days of a farm with a simple but sensible player and prints
/// how fast it grows. Run it after every change of the balance tables:
/// `dart run tool/simulate.dart [days] [seed]`.
library;

import 'dart:io';

import 'package:kamionka_rules/kamionka_rules.dart';

import '../test/helpers.dart';

const _sessionHours = [8, 12, 16, 19, 21];
const _sessionMinutes = 10;
const _stepSeconds = 12;

void main(List<String> arguments) {
  final days = arguments.isEmpty ? 14 : int.parse(arguments[0]);
  final seed = arguments.length < 2 ? 1 : int.parse(arguments[1]);
  final player = _Player(loadData(), seed);
  stdout.writeln(
    '| Day | Level | Coins | Fields | Workshops | Energy cap | Strikes | '
    'Rocks per strike | Slides per strike | Orders | Tasks | Charm | Renown | '
    'League |',
  );
  stdout.writeln('|${List.filled(14, ' ---: ').join('|')}|');
  for (var day = 0; day < days; day++) {
    player.playDay(day);
    stdout.writeln(player.row(day + 1));
  }
}

class _Player {
  _Player(this.data, int seed)
    : engine = GameEngine.newGame(
        data,
        seed: seed,
        farmName: 'Sim',
        now: _start,
      );

  static final int _start = DateTime.utc(2027, 3, 1, 8).millisecondsSinceEpoch;

  final GameData data;
  final GameEngine engine;

  GameState get state => engine.state;

  String row(int day) {
    final strikes = state.stat('strikes');
    String per(String key) =>
        (state.stat(key) / (strikes == 0 ? 1 : strikes)).toStringAsFixed(2);
    final workshops = state.placed.where(
      (entry) => data.building(entry.def).isWorkshop,
    );
    final rank =
        engine.leagueTable(state.lastTick).indexWhere((row) => row.isPlayer) +
        1;
    return '| $day | ${state.level} | ${state.coins} | '
        '${engine.ownedOf('field')} | ${workshops.length} | '
        '${engine.energyCap} | $strikes | ${per('rocks')} | ${per('slides')} | '
        '${state.stat('order')} | ${state.questsDone.length} | '
        '${engine.charm} | ${state.stat('renown')} | '
        '${engine.leagueTiers[state.leagueTier]} $rank |';
  }

  void playDay(int day) {
    for (final hour in _sessionHours) {
      final from = _start + day * msPerDay + (hour - 8) * msPerHour;
      _clearBoard(from);
      for (
        var second = 0;
        second < _sessionMinutes * 60;
        second += _stepSeconds
      ) {
        _step(from + second * msPerSecond);
      }
    }
  }

  /// Takes down orders that have waited since the last session.
  void _clearBoard(int now) {
    for (final order in List.of(state.orders)) {
      engine.dismiss(order.id, now);
    }
  }

  void _step(int now) {
    engine.tick(now);
    for (final quest in engine.activeQuests) {
      engine.claimQuest(quest.id);
    }
    for (final badge in data.badges) {
      engine.claimBadge(badge.id);
    }
    for (final entry in List.of(state.placed)) {
      if (entry.isBuilding) {
        engine.helpConstruction(entry.id, now);
      }
      engine
        ..collect(entry.id, now)
        ..harvest(entry.id, now);
    }
    for (final order in List.of(state.orders)) {
      engine.deliver(order.id, now);
    }
    _visit(now);
    _invest(now);
    _sow(now);
    _work(now);
    _strike(now);
    _sell(now);
  }

  void _visit(int now) {
    for (final id in data.neighbours.keys.take(5)) {
      for (var spot = 0; spot < engine.helpsPerVisit; spot++) {
        engine.help(id, spot, now);
      }
    }
  }

  /// Builds what is new, then raises what stands, the cheapest first, and puts
  /// some of the rest into decorations.
  void _invest(int now) {
    for (final def in data.buildings.values.where((def) => def.isWorkshop)) {
      if (engine.buildProblem(def) == null) {
        _place(def, now);
      }
    }
    if (engine.nextPlot != null) {
      for (final plot in const [1, 3, 5, 7, 2, 6, 8]) {
        engine.buyPlot(plot);
      }
    }
    final field = data.building('field');
    if (state.coins > 40 && engine.buildProblem(field) == null) {
      _place(field, now);
    }
    final standing = [
      for (final entry in state.placed)
        if (data.building(entry.def).maxLevel > 1) entry,
    ]..sort((a, b) => _price(a).compareTo(_price(b)));
    // Materials for a new workshop are kept aside.
    final wanted = data.buildings.values
        .where(
          (def) =>
              def.isWorkshop &&
              def.level <= state.level &&
              engine.ownedOf(def.id) == 0,
        )
        .firstOrNull;
    for (final entry in standing) {
      final cost = engine.upgradeCost(entry);
      final leaves =
          wanted == null ||
          (state.coins - cost.coins >= wanted.cost.coins &&
              cost.items.entries.every(
                (item) =>
                    state.count(item.key) - item.value >=
                    (wanted.cost.items[item.key] ?? 0),
              ));
      if (leaves) {
        engine.upgrade(entry.id, now);
      }
    }
    if (wanted == null && engine.charm < state.level * 6) {
      for (final def in data.buildings.values.where((def) => def.isDecor)) {
        if (def.charm > 1 && engine.buildProblem(def) == null) {
          _place(def, now);
        }
      }
    }
  }

  int _price(Placed entry) => engine.upgradeCost(entry).coins;

  void _place(BuildingDef def, int now) {
    for (var y = 0; y < data.mapSize; y += def.size) {
      for (var x = 0; x < data.mapSize; x += def.size) {
        if (engine.canPlace(def, x, y)) {
          engine.build(def.id, x, y, now);
          return;
        }
      }
    }
  }

  void _sow(int now) {
    final able = data.crops.values
        .where((crop) => crop.level <= state.level)
        .toList();
    for (final entry in state.placed) {
      if (data.building(entry.def).isField && entry.crop == null) {
        final crop = able.reduce(
          (a, b) => state.count(a.id) <= state.count(b.id) ? a : b,
        );
        engine.plant(entry.id, crop.id, now);
      }
    }
  }

  void _work(int now) {
    for (final entry in state.placed) {
      for (final recipe in data.building(entry.def).recipes.reversed) {
        if (recipe.outputs.keys.every((id) => state.count(id) < 60)) {
          engine.startJob(entry.id, recipe.id, now);
        }
      }
    }
  }

  void _strike(int now) {
    engine.chooseLayer(engine.openLayers - 1);
    final board = QuarryBoard(data, state.face, Rng(1));
    var best = 0;
    var size = 0;
    for (var cell = 0; cell < state.face.cells.length; cell++) {
      final reach = state.face.cells[cell] == kegCell
          ? board.blastAt(cell).length
          : board.groupAt(cell).length;
      if (reach > size) {
        size = reach;
        best = cell;
      }
    }
    engine.strike(best, now);
  }

  void _sell(int now) {
    if (engine.storageUsed < engine.storageCap * 0.85) {
      return;
    }
    for (final entry in Map.of(state.items).entries) {
      if (data.item(entry.key).takesRoom && entry.value > 60) {
        engine.sell(entry.key, entry.value - 60, now);
      }
    }
  }
}
