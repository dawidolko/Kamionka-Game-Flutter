/// Plays the first days of a farm with two simple but sensible players, one
/// keen and one casual, and prints how fast each farm grows. Run it after every change of the balance tables:
/// `dart run tool/simulate.dart [days] [seed]`.
library;

import 'dart:io';
import 'dart:math' as math;

import 'package:kamionka_rules/kamionka_rules.dart';

import '../test/helpers.dart';

const _stepSeconds = 12;

/// Keen: five visits a day of ten minutes. Casual: two of five minutes.
const _habits = [
  (name: 'Keen', hours: [8, 12, 16, 19, 21], minutes: 10),
  (name: 'Casual', hours: [8, 20], minutes: 5),
];

void main(List<String> arguments) {
  final days = arguments.isEmpty ? 14 : int.parse(arguments[0]);
  final seed = arguments.length < 2 ? 1 : int.parse(arguments[1]);
  final data = loadData();
  for (final habit in _habits) {
    _play(_Player(data, seed, habit.hours, habit.minutes), habit.name, days);
  }
}

void _play(_Player player, String name, int days) {
  stdout.writeln(
    '\n$name: ${player.hours.length} visits a day of ${player.minutes} '
    'minutes\n\n| Day | Level | Coins | Fields | Workshops | Energy cap | '
    'Strikes | Rocks per strike | Orders | Tasks | Bundles | Charm | Guild | House | '
    'Barn | Quarry | Renown | League |',
  );
  stdout.writeln('|${List.filled(17, ' ---: ').join('|')}|');
  for (var day = 0; day < days; day++) {
    player.playDay(day);
    stdout.writeln(player.row(day + 1));
  }
}

class _Player {
  _Player(this.data, int seed, this.hours, this.minutes)
    : engine = GameEngine.newGame(
        data,
        seed: seed,
        farmName: 'Sim',
        now: _start,
      );

  static final int _start = DateTime.utc(2027, 3, 1, 8).millisecondsSinceEpoch;

  final GameData data;
  final GameEngine engine;
  final List<int> hours;
  final int minutes;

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
        '${engine.energyCap} | $strikes | ${per('rocks')} | '
        '${state.stat('order')} | ${state.questsDone.length} | '
        '${state.stat('caravan')} | ${engine.charm} | ${state.stat('guild')} | '
        '${engine.houseLevel} | '
        '${engine.barnLevel} | ${engine.quarryLevel} | '
        '${state.stat('renown')} | '
        '${engine.leagueTiers[state.leagueTier]} $rank |';
  }

  void playDay(int day) {
    for (final hour in hours) {
      final from = _start + day * msPerDay + (hour - 8) * msPerHour;
      _clearBoard(from);
      for (var second = 0; second < minutes * 60; second += _stepSeconds) {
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
    engine
      ..joinGuild('pickaxe', now)
      ..claimGuild(now);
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
    _trade(now);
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

  /// Buys from the caravan what stands in the way of the next wall.
  void _trade(int now) {
    for (final offer in engine.caravanOffers) {
      if (!offer.bought &&
          offer.coins * 2 < state.coins &&
          state.count(offer.item) < 40) {
        engine.buyBundle(offer.index, now);
      }
    }
  }

  /// The first workshop the farm may have and does not have yet.
  BuildingDef? get _wanted => data.buildings.values
      .where(
        (def) =>
            def.isWorkshop &&
            def.level <= state.level &&
            engine.ownedOf(def.id) == 0,
      )
      .firstOrNull;

  /// Whether the next workshop still lacks this material.
  bool _lacks(String item) =>
      state.count(item) < (_wanted?.cost.items[item] ?? 0);

  /// Whether paying [cost] keeps what the next workshop needs.
  bool _spares(Cost cost) {
    final wanted = _wanted;
    return wanted == null ||
        (state.coins - cost.coins >= wanted.cost.coins &&
            cost.items.entries.every(
              (item) =>
                  state.count(item.key) - item.value >=
                  (wanted.cost.items[item.key] ?? 0),
            ));
  }

  /// Builds what is new, then raises what stands, the cheapest first, and puts
  /// some of the rest into decorations.
  void _invest(int now) {
    for (final def in data.buildings.values.where((def) => def.isWorkshop)) {
      if (engine.buildProblem(def) == null) {
        _place(def, now);
      }
    }
    final land = engine.nextPlot;
    if (land != null && _spares(land.cost)) {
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
    for (final entry in standing) {
      if (_spares(engine.upgradeCost(entry))) {
        engine.upgrade(entry.id, now);
      }
    }
    if (_wanted == null && engine.charm < state.level * 6) {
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

  /// Makes what the next workshop lacks first, then what the barn has least
  /// of, in the biggest batch there is.
  void _work(int now) {
    int rank(RecipeDef recipe) {
      final output = recipe.outputs.entries.first;
      return (_lacks(output.key) ? 0 : 100000) +
          state.count(output.key) * 100 -
          output.value;
    }

    for (final entry in state.placed) {
      final recipes = List.of(data.building(entry.def).recipes)
        ..sort((a, b) => rank(a).compareTo(rank(b)));
      for (final recipe in recipes) {
        if (recipe.outputs.keys.every((id) => state.count(id) < 60)) {
          engine.startJob(entry.id, recipe.id, now);
        }
      }
    }
  }

  void _strike(int now) {
    // Clay lies near the top, so a farm short of bricks digs there.
    final shallow = _lacks('brick') && state.count('clay') < 30;
    engine.chooseLayer(shallow ? 0 : engine.openLayers - 1);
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

  /// Keeps room in the barn: an equal share for everything it holds, and more
  /// of what the next workshop needs.
  void _sell(int now) {
    if (engine.storageUsed < engine.storageCap * 0.8) {
      return;
    }
    final share = engine.storageCap * 0.7 ~/ math.max(6, state.items.length);
    for (final entry in Map.of(state.items).entries) {
      final keep = math.max(share, _wanted?.cost.items[entry.key] ?? 0);
      if (data.item(entry.key).takesRoom && entry.value > keep) {
        engine.sell(entry.key, entry.value - keep, now);
      }
    }
  }
}
