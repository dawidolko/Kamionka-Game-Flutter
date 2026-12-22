part of '../engine.dart';

/// What happens while the clock runs, also when the game was closed.
extension TimeRules on GameEngine {
  /// Brings the farm up to [now].
  Outcome tick(int now) {
    if (now <= state.lastTick) {
      return _done();
    }
    _returnVisits(now);
    _refillEnergy(now);
    _finishConstructions(now);
    _refillOrders(now);
    _turnCaravan(now);
    _turnLeagueWeek(now);
    _turnGuild(now);
    state.lastTick = now;
    return _done();
  }

  void _refillEnergy(int now) {
    final cap = energyCap;
    if (state.energy >= cap) {
      state.energyAt = now;
      return;
    }
    final points = (now - state.energyAt) ~/ energyPointMs;
    if (points <= 0) {
      return;
    }
    if (state.energy + points >= cap) {
      state.energy = cap;
      state.energyAt = now;
    } else {
      state.energy += points;
      state.energyAt += points * energyPointMs;
    }
  }

  bool _spendEnergy(int points, int now) {
    if (state.energy < points) {
      return false;
    }
    if (state.energy >= energyCap) {
      state.energyAt = now;
    }
    state.energy -= points;
    return true;
  }

  void _finishConstructions(int now) {
    for (final entry in state.placed) {
      if (entry.isBuilding && entry.buildEnd <= now) {
        _finishConstruction(entry);
      }
    }
  }

  void _finishConstruction(Placed entry) {
    entry
      ..level = entry.level + 1
      ..buildStart = 0
      ..buildEnd = 0;
    if (entry.level == 1) {
      _count('built.${entry.def}');
    }
    _gainXp(4 + data.building(entry.def).level * 3 + entry.level * 3);
    _emit(
      GameEvent(
        GameEventType.built,
        id: entry.def,
        amount: entry.level,
        target: entry.id,
      ),
    );
  }
}
