part of '../engine.dart';

/// Work in the quarry.
extension QuarryRules on GameEngine {
  /// True when the bed with this index can be worked.
  bool layerOpen(int index) =>
      quarryLevel >= data.layers[index].quarryLevel &&
      state.stat('rocks') >= data.layers[index].dug;

  /// Number of open beds.
  int get openLayers {
    var open = 0;
    for (var i = 0; i < data.layers.length; i++) {
      if (layerOpen(i)) {
        open++;
      }
    }
    return open;
  }

  Outcome chooseLayer(int index) {
    if (index < 0 || index >= data.layers.length) {
      return const Outcome.refused(Problem.notFound);
    }
    if (!layerOpen(index)) {
      return const Outcome.refused(Problem.levelTooLow);
    }
    if (index != state.face.layer) {
      _withRng((rng) => QuarryBoard(data, state.face, rng).fill(index));
    }
    return _done();
  }

  int yieldPercentAt(int now) =>
      100 +
      (quarryLevel - 1) * (data.board['yieldPercentPerQuarryLevel'] as int) +
      calendar.seasonAt(now).quarryBonusPercent;

  /// Strikes a cell of the face for one point of energy. [onResult] receives
  /// the waves so the interface can play them.
  Outcome strike(int cell, int now, {void Function(StrikeResult)? onResult}) {
    if (cell < 0 || cell >= state.face.cells.length) {
      return const Outcome.refused(Problem.notFound);
    }
    if (!_spendEnergy(1, now)) {
      return const Outcome.refused(Problem.noEnergy);
    }
    final layer = data.layers[state.face.layer];
    final won = <String, int>{};
    final (result, xp, points) = _withRng((rng) {
      int rounded(double exact) =>
          exact.floor() + (rng.chance(exact - exact.floor()) ? 1 : 0);

      final result = QuarryBoard(data, state.face, rng).strike(cell);
      final percent = yieldPercentAt(now);
      for (final entry in result.rocks.entries) {
        won[entry.key] = rounded(entry.value * percent / 100);
      }
      final rocks = result.rocksBroken;
      return (
        result,
        rounded(rocks * layer.xpPerTen / 10),
        rounded(
          rocks * _pointsFor('rockPerTen') / 10 +
              result.slides * _pointsFor('slide'),
        ),
      );
    });
    _count('strikes');
    _count('rocks', result.rocksBroken);
    _count('slides', result.slides);
    _count('kegs', result.kegsUsed);
    for (final entry in won.entries) {
      _count('mine.${entry.key}', entry.value);
    }
    _gainPoints(points);
    _store(won);
    _gainXp(xp);
    onResult?.call(result);
    return _done();
  }
}
