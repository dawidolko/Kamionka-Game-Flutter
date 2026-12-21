part of '../engine.dart';

/// Tasks that lead the player through the village, and badges for the long run.
extension QuestRules on GameEngine {
  /// Value of a counter: a plain statistic, or something read from the farm
  /// (`level.<building>`, `charm`, `plots`, `layer`).
  int statOf(String key) {
    if (key.startsWith('level.')) {
      return state.firstOf(key.substring(6))?.level ?? 0;
    }
    return switch (key) {
      'charm' => charm,
      'plots' => state.plots.length,
      'layer' => openLayers,
      _ => state.stat(key),
    };
  }

  /// The tasks on the list now.
  List<QuestDef> get activeQuests => data.quests
      .where((quest) => !state.questsDone.contains(quest.id))
      .take(data.activeQuests)
      .toList();

  bool questReady(QuestDef quest) => statOf(quest.stat) >= quest.count;

  /// Steps of [badge] already taken, 0 to 3.
  int badgeStep(BadgeDef badge) => state.badges[badge.id] ?? 0;

  bool badgeReady(BadgeDef badge) {
    final step = badgeStep(badge);
    return step < badge.steps.length && statOf(badge.stat) >= badge.steps[step];
  }

  /// Takes the next step of a badge and its reward.
  Outcome claimBadge(String id) {
    final badge = data.badges.where((badge) => badge.id == id).firstOrNull;
    if (badge == null) {
      return const Outcome.refused(Problem.notFound);
    }
    if (!badgeReady(badge)) {
      return const Outcome.refused(Problem.notReady);
    }
    final step = badgeStep(badge);
    state.badges[id] = step + 1;
    _emit(GameEvent(GameEventType.badge, id: id, amount: step + 1));
    _earn(data.badgeCoins[step]);
    _store({'agate': data.badgeAgates[step]});
    return _done();
  }

  Outcome claimQuest(String id) {
    for (final quest in activeQuests) {
      if (quest.id != id) {
        continue;
      }
      if (!questReady(quest)) {
        return const Outcome.refused(Problem.notReady);
      }
      state.questsDone.add(id);
      _emit(GameEvent(GameEventType.questDone, id: id));
      _earn(quest.coins);
      _store(quest.items);
      _gainXp(quest.xp);
      return _done();
    }
    return const Outcome.refused(Problem.notFound);
  }
}
