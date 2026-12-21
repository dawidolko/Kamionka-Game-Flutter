/// The rock face: striking a group breaks it, the rocks above come down, and a
/// big enough group formed by the fall breaks by itself as a slide. The first
/// slide of a strike leaves a powder keg behind.
library;

import 'dart:math' as math;

import 'definitions.dart';
import 'rng.dart';
import 'state.dart';

/// A powder keg. It lies on the face like a rock.
const String kegCell = 'keg';

/// A rock that moved or arrived. [fromY] is above the face for new rocks.
class Fall {
  const Fall(this.x, this.fromY, this.toY, this.rock);

  final int x;
  final int fromY;
  final int toY;
  final String rock;
}

/// One wave of breaking and falling.
class StrikeStep {
  const StrikeStep({
    required this.broken,
    required this.falls,
    required this.isSlide,
    this.kegAt,
  });

  /// Broken cells: index on the face and what was there.
  final Map<int, String> broken;
  final List<Fall> falls;
  final bool isSlide;

  /// Where a new keg appeared.
  final int? kegAt;
}

/// Everything one strike did to the face.
class StrikeResult {
  const StrikeResult(this.steps, this.rocks, this.slides, this.kegsUsed);

  final List<StrikeStep> steps;

  /// Items won, before the bonuses of the quarry.
  final Map<String, int> rocks;
  final int slides;
  final int kegsUsed;

  /// Rocks that broke in all waves, kegs not counted.
  int get rocksBroken => steps.fold(
    0,
    (sum, step) =>
        sum + step.broken.values.where((rock) => rock != kegCell).length,
  );
}

/// Works on a [QuarryFace] with the numbers of the rocks table.
class QuarryBoard {
  QuarryBoard(this.data, this.face, this.rng);

  final GameData data;
  final QuarryFace face;
  final Rng rng;

  int _setting(String key) => data.board[key] as int;

  LayerDef get layer => data.layers[face.layer];

  /// Lays a new face for [layerIndex].
  void fill(int layerIndex) {
    face
      ..layer = layerIndex
      ..width = _setting('width')
      ..height = _setting('height');
    face.cells = [
      for (var i = 0; i < face.width * face.height; i++)
        rng.weighted(layer.weights),
    ];
  }

  /// Connected cells of the same rock, starting from [start].
  Set<int> groupAt(int start) {
    final rock = face.cells[start];
    final group = <int>{start};
    final open = <int>[start];
    while (open.isNotEmpty) {
      final cell = open.removeLast();
      for (final next in _around(cell)) {
        if (face.cells[next] == rock && group.add(next)) {
          open.add(next);
        }
      }
    }
    return group;
  }

  Iterable<int> _around(int cell) sync* {
    final x = cell % face.width;
    final y = cell ~/ face.width;
    if (x > 0) yield cell - 1;
    if (x < face.width - 1) yield cell + 1;
    if (y > 0) yield cell - face.width;
    if (y < face.height - 1) yield cell + face.width;
  }

  /// Cells hit by the keg at [start], with every keg it sets off.
  Set<int> blastAt(int start) {
    final hit = <int>{};
    final open = <int>[start];
    final kegs = <int>{start};
    while (open.isNotEmpty) {
      final cell = open.removeLast();
      final cx = cell % face.width;
      final cy = cell ~/ face.width;
      for (var y = cy - 1; y <= cy + 1; y++) {
        for (var x = cx - 1; x <= cx + 1; x++) {
          if (x < 0 || y < 0 || x >= face.width || y >= face.height) {
            continue;
          }
          final index = y * face.width + x;
          hit.add(index);
          if (face.cells[index] == kegCell && kegs.add(index)) {
            open.add(index);
          }
        }
      }
    }
    return hit;
  }

  /// Strikes the cell and lets everything settle.
  StrikeResult strike(int cell) {
    final steps = <StrikeStep>[];
    final won = <String, int>{};
    var slides = 0;
    final isKeg = face.cells[cell] == kegCell;
    final kegsUsed = isKeg
        ? blastAt(cell).where((i) => face.cells[i] == kegCell).length
        : 0;
    final first = isKeg ? blastAt(cell) : groupAt(cell);
    final makesKeg = !isKeg && first.length >= _setting('kegFrom');
    var moved = _break(first, won, steps, 0, kegAt: makesKeg ? cell : null);

    while (slides < _setting('slideLimit')) {
      final loose = _looseGroup(moved);
      if (loose == null) {
        break;
      }
      slides++;
      moved = _break(
        loose,
        won,
        steps,
        slides,
        kegAt: slides == 1 ? loose.reduce(math.max) : null,
      );
    }
    return StrikeResult(steps, won, slides, kegsUsed);
  }

  /// The biggest group that contains a moved rock and is heavy enough to slide.
  Set<int>? _looseGroup(Set<int> moved) {
    Set<int>? best;
    final seen = <int>{};
    for (final cell in moved) {
      if (seen.contains(cell) || face.cells[cell] == kegCell) {
        continue;
      }
      final group = groupAt(cell);
      seen.addAll(group);
      if (group.length >= _setting('slideFrom') &&
          group.length > (best?.length ?? 0)) {
        best = group;
      }
    }
    return best;
  }

  Set<int> _break(
    Set<int> cells,
    Map<String, int> won,
    List<StrikeStep> steps,
    int slide, {
    int? kegAt,
  }) {
    final broken = {for (final cell in cells) cell: face.cells[cell]};
    final counts = <String, int>{};
    for (final rock in broken.values) {
      if (rock != kegCell) {
        counts[rock] = (counts[rock] ?? 0) + 1;
      }
    }
    for (final entry in counts.entries) {
      final extra = entry.value ~/ _setting('bigGroupBonusEvery');
      final slideBonus =
          entry.value * slide * _setting('slideBonusPercent') ~/ 100;
      won[entry.key] = (won[entry.key] ?? 0) + entry.value + extra + slideBonus;
    }

    final grid = List<String?>.of(face.cells);
    for (final cell in cells) {
      grid[cell] = null;
    }
    if (kegAt != null) {
      grid[kegAt] = kegCell;
    }

    final falls = <Fall>[];
    final moved = <int>{};
    for (var x = 0; x < face.width; x++) {
      var target = face.height - 1;
      for (var y = face.height - 1; y >= 0; y--) {
        final rock = grid[y * face.width + x];
        if (rock == null) {
          continue;
        }
        if (y != target) {
          grid[target * face.width + x] = rock;
          grid[y * face.width + x] = null;
          falls.add(Fall(x, y, target, rock));
          moved.add(target * face.width + x);
        }
        target--;
      }
      final missing = target + 1;
      for (var y = target; y >= 0; y--) {
        final rock = rng.weighted(layer.weights);
        grid[y * face.width + x] = rock;
        falls.add(Fall(x, y - missing, y, rock));
        moved.add(y * face.width + x);
      }
    }
    face.cells = [for (final rock in grid) rock!];
    steps.add(
      StrikeStep(
        broken: broken,
        falls: falls,
        isSlide: slide > 0,
        kegAt: kegAt,
      ),
    );
    return moved;
  }
}
