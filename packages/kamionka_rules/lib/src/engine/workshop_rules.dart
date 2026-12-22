part of '../engine.dart';

/// Workshops and animal houses: queues of jobs.
extension WorkshopRules on GameEngine {
  int queueSize(Placed entry) =>
      math.min(data.whole('upgrades', 'queueMax'), 1 + entry.level);

  /// Time of one job in this workshop at its present level.
  int jobMs(Placed entry, RecipeDef recipe) =>
      recipe.seconds *
      msPerSecond *
      100 ~/
      (100 +
          math.max(0, entry.level - 1) *
              data.whole('upgrades', 'speedPercentPerLevel'));

  int finishedJobs(Placed entry, int now) =>
      entry.jobs.where((job) => job.end <= now).length;

  /// Queues [recipeId].
  Outcome startJob(int id, String recipeId, int now) {
    final entry = state.byId(id);
    if (entry == null || !data.building(entry.def).isWorkshop) {
      return const Outcome.refused(Problem.notFound);
    }
    if (entry.level == 0) {
      return const Outcome.refused(Problem.busy);
    }
    final recipe = data.recipe(entry.def, recipeId);
    if (entry.level < recipe.buildingLevel) {
      return const Outcome.refused(Problem.levelTooLow);
    }
    if (entry.jobs.length >= queueSize(entry)) {
      return const Outcome.refused(Problem.queueFull);
    }
    if (!_has(recipe.inputs)) {
      return const Outcome.refused(Problem.noItems);
    }
    _take(recipe.inputs);
    final start = entry.jobs.isEmpty ? now : math.max(now, entry.jobs.last.end);
    entry.jobs.add(
      Job(recipe: recipeId, start: start, end: start + jobMs(entry, recipe)),
    );
    _emit(GameEvent(GameEventType.jobStarted, id: recipeId, target: id));
    return _done();
  }

  /// Takes everything that is ready.
  Outcome collect(int id, int now) {
    final entry = state.byId(id);
    if (entry == null) {
      return const Outcome.refused(Problem.notFound);
    }
    final ready = entry.jobs.where((job) => job.end <= now).toList();
    if (ready.isEmpty) {
      return const Outcome.refused(Problem.notReady);
    }
    entry.jobs.removeWhere((job) => job.end <= now);
    final items = <String, int>{};
    var xp = 0;
    for (final job in ready) {
      final recipe = data.recipe(entry.def, job.recipe);
      for (final output in recipe.outputs.entries) {
        items[output.key] = (items[output.key] ?? 0) + output.value;
        _count('make.${output.key}', output.value);
      }
      xp += recipe.xp;
      _count('jobs');
      _gainPoints(_pointsFor('job'));
    }
    _emit(GameEvent(GameEventType.collected, id: entry.def, target: id));
    _store(items, target: id);
    _gainXp(xp);
    return _done();
  }
}
