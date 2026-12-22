/// Meadows, woods and the edges of the farm. Placed once from a fixed seed, so
/// every farm lies in the same valley.
library;

import 'dart:ui';

import 'package:kamionka_rules/kamionka_rules.dart';

import 'iso.dart';

/// Colours and tints of one season.
class SeasonLook {
  const SeasonLook(this.ground, this.meadow, this.light, this.leaves);

  final Color ground;
  final Color meadow;
  final Color light;

  /// Tint for trees and grass, null for the drawn colours.
  final ColorFilter? leaves;

  static const Map<String, SeasonLook> all = {
    'spring': SeasonLook(
      Color(0xFF9DB95C),
      Color(0xFFB2CB6E),
      Color(0xFFC4D886),
      null,
    ),
    'summer': SeasonLook(
      Color(0xFF9FB257),
      Color(0xFFB4C467),
      Color(0xFFCBD27F),
      ColorFilter.matrix([
        ...[1.04, 0.04, 0, 0, 0],
        ...[0, 1, 0, 0, 0],
        ...[0, 0, 0.92, 0, 0],
        ...[0, 0, 0, 1, 0],
      ]),
    ),
    'autumn': SeasonLook(
      Color(0xFFB3A256),
      Color(0xFFC6B467),
      Color(0xFFDCC67E),
      ColorFilter.matrix([
        ...[1, 0.52, 0, 0, 8],
        ...[0.1, 0.72, 0, 0, 0],
        ...[0, 0, 0.72, 0, 0],
        ...[0, 0, 0, 1, 0],
      ]),
    ),
    'winter': SeasonLook(
      Color(0xFFD3DCE2),
      Color(0xFFE6ECEE),
      Color(0xFFF6F9F9),
      ColorFilter.matrix([
        ...[0.52, 0.2, 0.12, 0, 66],
        ...[0.14, 0.56, 0.14, 0, 72],
        ...[0.12, 0.2, 0.54, 0, 82],
        ...[0, 0, 0, 1, 0],
      ]),
    ),
  };
}

/// Something that grows wild.
class Wild {
  const Wild(this.sprite, this.x, this.y, this.plot);

  final String sprite;
  final double x;
  final double y;

  /// The plot it stands on, -1 outside the farm.
  final int plot;

  double get depth => x + y + 1;

  /// Grass lies under everything that stands.
  bool get isFlat =>
      sprite.startsWith('n_grass') ||
      sprite == 'n_meadow' ||
      sprite == 'n_pebbles';
}

/// Where the caravan stops: on the road below the farm.
const Wild caravanStop = Wild('a_wagon', 13, 24.3, -1);

class Landscape {
  Landscape(this.data) : wilds = _grow(data);

  /// How far the drawn valley reaches beyond the farm, in tiles.
  static const double margin = 13;

  final GameData data;
  final List<Wild> wilds;

  static List<Wild> _grow(GameData data) {
    final rng = Rng.of('valley');
    final size = data.mapSize;
    final wilds = <Wild>[];
    double roll(double low, double high) => low + (high - low) * rng.next();

    const woods = ['n_oak', 'n_pine', 'n_pine', 'n_birch', 'n_oak', 'n_bush'];
    const undergrowth = ['n_bush', 'n_berryBush', 'n_boulder', 'n_stump'];
    const grass = ['n_grassA', 'n_grassB', 'n_meadow', 'n_grassA', 'n_pebbles'];

    bool inQuarry(double x, double y) =>
        x < data.plotSize && y < data.plotSize && x > -6 && y > -6;

    for (var i = 0; i < 620; i++) {
      final x = roll(-margin, size + margin);
      final y = roll(-margin, size + margin);
      final inside = x > -0.6 && y > -0.6 && x < size && y < size;
      if (inside || inQuarry(x, y)) {
        continue;
      }
      final sprite = rng.chance(0.62)
          ? rng.pick(woods)
          : rng.chance(0.4)
          ? rng.pick(undergrowth)
          : rng.pick(grass);
      wilds.add(Wild(sprite, x, y, -1));
    }
    for (var plot = 0; plot < 9; plot++) {
      if (plot == data.quarryPlot) {
        continue;
      }
      final left = (plot % data.plotsPerSide) * data.plotSize.toDouble();
      final top = (plot ~/ data.plotsPerSide) * data.plotSize.toDouble();
      for (var i = 0; i < 44; i++) {
        final sprite = i < 13
            ? rng.pick(woods)
            : i < 19
            ? rng.pick(undergrowth)
            : rng.pick(grass);
        wilds.add(
          Wild(
            sprite,
            left + roll(0, data.plotSize - 1),
            top + roll(0, data.plotSize - 1),
            plot,
          ),
        );
      }
    }
    return wilds..sort((a, b) => a.depth.compareTo(b.depth));
  }

  /// Draws the ground of the whole valley into a picture.
  Picture paintGround(SeasonLook look, Set<int> plots) {
    final recorder = PictureRecorder();
    final canvas = Canvas(recorder);
    final size = data.mapSize.toDouble();
    final rng = Rng.of('ground');
    final area = Rect.fromLTRB(-3400, -1500, 3400, 2800);
    canvas.drawRect(area, Paint()..color = look.ground);

    final soft = Paint()
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 26);
    for (var i = 0; i < 190; i++) {
      final center = Offset(
        area.left + rng.next() * area.width,
        area.top + rng.next() * area.height,
      );
      soft.color = (rng.chance(0.5) ? look.light : const Color(0xFF6C7F3E))
          .withValues(alpha: 0.13 + rng.next() * 0.1);
      canvas.drawOval(
        Rect.fromCenter(
          center: center,
          width: 160 + rng.next() * 420,
          height: 70 + rng.next() * 170,
        ),
        soft,
      );
    }

    _paintRoad(canvas, size);
    for (final plot in plots) {
      _paintPlot(canvas, look, plot);
    }
    _paintFence(canvas, plots);
    return recorder.endRecording();
  }

  void _paintRoad(Canvas canvas, double size) {
    final road = Path()
      ..addPolygon([
        isoPoint(size + 0.4, -9),
        isoPoint(size + 1.5, -9),
        isoPoint(size + 1.5, size + 1.5),
        isoPoint(-9, size + 1.5),
        isoPoint(-9, size + 0.4),
        isoPoint(size + 0.4, size + 0.4),
      ], true);
    canvas
      ..drawPath(
        road,
        Paint()
          ..color = const Color(0xFFBFA673)
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 5),
      )
      ..save()
      ..clipPath(road);
    final rng = Rng.of('road');
    final stone = Paint();
    for (var i = 0; i < 700; i++) {
      final along = -9 + rng.next() * (size + 10);
      final across = size + 0.45 + rng.next();
      final center = i.isEven
          ? isoPoint(across, along)
          : isoPoint(along, across);
      stone.color =
          (rng.chance(0.5) ? const Color(0xFFE2D2A8) : const Color(0xFF98835A))
              .withValues(alpha: 0.5);
      canvas.drawOval(
        Rect.fromCenter(
          center: center,
          width: 5 + rng.next() * 13,
          height: 3 + rng.next() * 5,
        ),
        stone,
      );
    }
    canvas.restore();
  }

  void _paintPlot(Canvas canvas, SeasonLook look, int plot) {
    final side = data.plotSize.toDouble();
    final x = (plot % data.plotsPerSide) * side;
    final y = (plot ~/ data.plotsPerSide) * side;
    final shape = tileRect(x, y, side, side);
    canvas
      ..drawPath(shape, Paint()..color = look.meadow)
      ..save()
      ..clipPath(shape);
    final stripe = Paint()..color = look.light.withValues(alpha: 0.22);
    for (var i = 0; i < side; i += 2) {
      canvas.drawPath(tileRect(x + i, y, 1, side), stripe);
    }
    final rng = Rng.of('plot-$plot');
    final speck = Paint()
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;
    for (var i = 0; i < 260; i++) {
      final at = isoPoint(x + rng.next() * side, y + rng.next() * side);
      speck.color = (rng.chance(0.5) ? look.light : const Color(0xFF6B7F3A))
          .withValues(alpha: 0.4);
      canvas.drawLine(at, at + Offset(rng.next() * 3 - 1.5, -4), speck);
    }
    canvas.restore();
  }

  /// Stakes and a rope along the border of the owned land.
  void _paintFence(Canvas canvas, Set<int> plots) {
    final per = data.plotsPerSide;
    final side = data.plotSize.toDouble();
    bool owned(int column, int row) =>
        column >= 0 &&
        row >= 0 &&
        column < per &&
        row < per &&
        plots.contains(row * per + column);
    final rope = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.8
      ..color = const Color(0xFFD9C08C);
    final ink = Paint()
      ..strokeWidth = 5.2
      ..strokeCap = StrokeCap.round
      ..color = const Color(0xCC3B2A2E);
    final wood = Paint()
      ..strokeWidth = 3.2
      ..strokeCap = StrokeCap.round
      ..color = const Color(0xFFB98A5C);

    void edge(double ax, double ay, double bx, double by) {
      const steps = 4;
      Offset at(int i, double z) =>
          isoPoint(ax + (bx - ax) * i / steps, ay + (by - ay) * i / steps, z);
      for (var i = 0; i < steps; i++) {
        final from = at(i, 11);
        final to = at(i + 1, 11);
        final middle = Offset.lerp(from, to, 0.5)! + const Offset(0, 10);
        canvas.drawPath(
          Path()
            ..moveTo(from.dx, from.dy)
            ..quadraticBezierTo(middle.dx, middle.dy, to.dx, to.dy),
          rope,
        );
      }
      for (var i = 0; i <= steps; i++) {
        canvas
          ..drawLine(at(i, 0), at(i, 14), ink)
          ..drawLine(at(i, 0), at(i, 14), wood);
      }
    }

    for (var row = 0; row < per; row++) {
      for (var column = 0; column < per; column++) {
        if (!owned(column, row)) {
          continue;
        }
        final x = column * side;
        final y = row * side;
        final quarryAbove = (row - 1) * per + column == data.quarryPlot;
        final quarryLeft = row * per + column - 1 == data.quarryPlot;
        if (!owned(column, row - 1) && !(row > 0 && quarryAbove)) {
          edge(x, y, x + side, y);
        }
        if (!owned(column - 1, row) && !(column > 0 && quarryLeft)) {
          edge(x, y, x, y + side);
        }
        if (!owned(column + 1, row)) {
          edge(x + side, y, x + side, y + side);
        }
        if (!owned(column, row + 1)) {
          edge(x, y + side, x + side, y + side);
        }
      }
    }
  }
}
