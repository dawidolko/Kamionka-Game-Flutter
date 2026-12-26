/* What an action did, so the interface can show it and play a sound. */
library;

enum GameEventType {
  coins,
  items,
  xp,
  levelUp,
  planted,
  harvested,
  watered,
  placed,
  built,
  collected,
  jobStarted,
  orderDone,
  questDone,
  badge,
  bonus,
  helped,
  leagueEnded,
  guildDone,
  friendship,
  overflowSold,
}

class GameEvent {
  const GameEvent(
    this.type, {
    this.id = '',
    this.amount = 0,
    this.items = const {},
    this.target,
    this.from = '',
  });

  final GameEventType type;
  final String id;
  final int amount;
  final Map<String, int> items;

  final int? target;

  final String from;
}

enum Problem {
  notFound,
  noCoins,
  noItems,
  noEnergy,
  noRoom,
  barnFull,
  levelTooLow,
  limitReached,
  busy,
  notReady,
  queueFull,
  maxLevel,
  alreadyDone,
  badCode,
  ownCode,
}

class Outcome {
  const Outcome.ok([this.events = const []]) : problem = null;
  const Outcome.refused(Problem this.problem) : events = const [];

  final Problem? problem;
  final List<GameEvent> events;

  bool get ok => problem == null;
}
