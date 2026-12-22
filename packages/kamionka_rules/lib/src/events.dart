/// What an action did, so the interface can show it and play a sound.
library;

/// Kinds of [GameEvent].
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

/// One result of an action. [id] names the thing, [amount] says how many.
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

  /// The building the event belongs to.
  final int? target;

  /// The visitor behind a bonus.
  final String from;
}

/// Reasons why an action was refused. The interface has a text for each.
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

/// The answer to an action.
class Outcome {
  const Outcome.ok([this.events = const []]) : problem = null;
  const Outcome.refused(Problem this.problem) : events = const [];

  final Problem? problem;
  final List<GameEvent> events;

  bool get ok => problem == null;
}
