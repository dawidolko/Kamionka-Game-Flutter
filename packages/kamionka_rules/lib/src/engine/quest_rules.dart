part of '../engine.dart';

/// Tasks that lead the player through the village.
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
