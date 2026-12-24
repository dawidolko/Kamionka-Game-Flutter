/// Meadows, woods and the edges of the farm. Placed once from a fixed seed, so
/// every farm lies in the same valley.
library;

import 'dart:ui';

import 'package:kamionka_rules/kamionka_rules.dart';

import '../art/atlas.dart';
import 'iso.dart';

/// The ground and the tints of one season.
class SeasonLook {
  const SeasonLook({
    this.snowy = false,
    this.grass,
    this.leaves,
    this.light = const Color(0xFFE4F08A),
    this.dark = const Color(0xFF3F6A2A),
  });

  /// Snow lies on the ground, the roofs and the trees.
  final bool snowy;

  /// Tint of the meadow, null for the rendered colours.
  final ColorFilter? grass;

  /// Tint of trees and wild grass, null for the rendered colours.
  final ColorFilter? leaves;

  /// Large soft patches that keep the meadow from looking tiled.
  final Color light;
  final Color dark;

  static const Map<String, SeasonLook> all = {
    'spring': SeasonLook(),
    'summer': SeasonLook(
      grass: ColorFilter.matrix([
        ...[1.04, 0.07, 0, 0, 0],
        ...[0, 0.99, 0, 0, 0],
        ...[0, 0, 0.9, 0, 0],
        ...[0, 0, 0, 1, 0],
      ]),
      leaves: ColorFilter.matrix([
        ...[1.02, 0.03, 0, 0, 0],
        ...[0, 0.96, 0, 0, 0],
        ...[0, 0, 0.92, 0, 0],
        ...[0, 0, 0, 1, 0],
      ]),
      light: Color(0xFFF3EC8C),
    ),
    'autumn': SeasonLook(
      grass: ColorFilter.matrix([
        ...[0.98, 0.18, 0, 0, 0],
        ...[0.08, 0.82, 0, 0, 0],
        ...[0, 0.04, 0.82, 0, 0],
        ...[0, 0, 0, 1, 0],
      ]),
      leaves: ColorFilter.matrix([
        ...[1, 0.5, 0, 0, 4],
        ...[0.12, 0.68, 0, 0, 0],
        ...[0, 0, 0.76, 0, 0],
        ...[0, 0, 0, 1, 0],
      ]),
      light: Color(0xFFF2D27A),
      dark: Color(0xFF7A5A26),
    ),
    'winter': SeasonLook(
      snowy: true,
      light: Color(0xFFFFFFFF),
      dark: Color(0xFF9DB4CC),
    ),
  };
}

/// Something that grows wild.
class Wild {
  const Wild(this.sprite, this.x, this.y, this.plot, {this.size = 1});

  final String sprite;
  final double x;
  final double y;

  /// The plot it stands on, -1 outside the farm.
  final int plot;

  /// Trees of one kind are not all of one height.
  final double size;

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

    const woods = [
      ...['n_oak', 'n_pine', 'n_pine2', 'n_birch', 'n_oak2', 'n_bush'],
      ...['n_pine', 'n_oak', 'n_birch2', 'n_pine2'],
    ];
    const undergrowth = ['n_bush', 'n_berryBush', 'n_boulder', 'n_stump'];
    const grass = ['n_grassA', 'n_grassB', 'n_meadow', 'n_grassA', 'n_pebbles'];

    bool inQuarry(double x, double y) =>
        x < data.plotSize && y < data.plotSize && x > -6 && y > -6;

    double height() => 0.84 + rng.next() * 0.34;
    bool onRoad(double x, double y) =>
        (x > size - 0.7 && x < size + 1.9 && y < size + 1.9) ||
        (y > size - 0.7 && y < size + 1.9 && x < size + 1.9);

    for (var i = 0; i < 1050; i++) {
      final x = roll(-margin, size + margin);
      final y = roll(-margin, size + margin);
      final inside = x > -0.6 && y > -0.6 && x < size && y < size;
      if (inside || inQuarry(x, y) || onRoad(x, y)) {
        continue;
      }
      final sprite = rng.chance(0.62)
          ? rng.pick(woods)
          : rng.chance(0.4)
          ? rng.pick(undergrowth)
          : rng.pick(grass);
      wilds.add(Wild(sprite, x, y, -1, size: height()));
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
            size: height(),
          ),
        );
      }
    }
    for (var i = 0; i < 150; i++) {
      final along = roll(-9, size + 1.4);
      final across = size + (i.isEven ? -0.45 : 1.15) + roll(-0.16, 0.16);
      final sprite = rng.pick(grass);
      wilds.add(
        i % 4 < 2
            ? Wild(sprite, across, along, -1)
            : Wild(sprite, along, across, -1),
      );
    }
    return wilds..sort((a, b) => a.depth.compareTo(b.depth));
  }

  /// Draws the ground of the whole valley into a picture.
  Picture paintGround(SeasonLook look, Set<int> plots) {
    final recorder = PictureRecorder();
    final canvas = Canvas(recorder);
    final size = data.mapSize.toDouble();
    final rng = Rng.of('ground');
    const area = Rect.fromLTRB(-3400, -1500, 3400, 2800);
    canvas.drawRect(
      area,
      groundPaint(look.snowy ? Ground.snow : Ground.meadow)
        ..colorFilter = look.grass,
    );

    final soft = Paint();
    void patch(double spread, double strength) {
      final center = Offset(
        area.left + rng.next() * area.width,
        area.top + rng.next() * area.height,
      );
      final wide = spread * (0.6 + rng.next());
      soft
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, spread / 7)
        ..color = (rng.chance(0.5) ? look.light : look.dark).withValues(
          alpha: strength * (0.6 + rng.next() * 0.8),
        );
      canvas.drawOval(
        Rect.fromCenter(
          center: center,
          width: wide,
          height: wide * (0.35 + rng.next() * 0.2),
        ),
        soft,
      );
    }

    for (var i = 0; i < 90; i++) {
      patch(620, 0.09);
    }
    for (var i = 0; i < 210; i++) {
      patch(190, 0.08);
    }

    _paintRoad(canvas, size, look);
    for (final plot in plots) {
      _paintPlot(canvas, look, plot);
    }
    return recorder.endRecording();
  }

  /// A road with uneven edges and two ruts, around the farm.
  void _paintRoad(Canvas canvas, double size, SeasonLook look) {
    final rng = Rng.of('road');
    double sway() => (rng.next() - 0.5) * 0.24;
    final inner = size + 0.42;
    final outer = size + 1.5;
    final road = Path()
      ..addPolygon([
        for (var v = -9.0; v < inner; v += 0.6) isoPoint(inner + sway(), v),
        for (var v = inner; v > -9; v -= 0.6) isoPoint(v, inner + sway()),
        for (var v = -9.0; v < outer; v += 0.6) isoPoint(v, outer + sway()),
        for (var v = outer; v > -9; v -= 0.6) isoPoint(outer + sway(), v),
      ], true);
    final earth = groundPaint(Ground.road)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 6);
    if (look.snowy) {
      earth.color = const Color(0x99FFFFFF);
    }
    canvas.drawPath(road, earth);
    final rut = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 7
      ..strokeJoin = StrokeJoin.round
      ..color = const Color(0x2E5B4526)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 2.5);
    for (final at in [size + 0.74, size + 1.18]) {
      canvas.drawPath(
        Path()..addPolygon([
          for (var v = -9.0; v < at; v += 0.8) isoPoint(at + sway() / 5, v),
          for (var v = at; v > -9; v -= 0.8) isoPoint(v, at + sway() / 5),
        ], false),
        rut,
      );
    }
  }

  /// The land of the farm is mown: a little lighter, in soft stripes.
  void _paintPlot(Canvas canvas, SeasonLook look, int plot) {
    final side = data.plotSize.toDouble();
    final x = (plot % data.plotsPerSide) * side;
    final y = (plot ~/ data.plotsPerSide) * side;
    canvas.drawPath(
      tileRect(x, y, side, side),
      Paint()..color = look.light.withValues(alpha: 0.1),
    );
    final stripe = Paint()
      ..color = look.light.withValues(alpha: 0.1)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 2);
    for (var i = 0; i < side; i += 2) {
      canvas.drawPath(tileRect(x + i, y, 1, side), stripe);
    }
  }

  /// A fence along the border of the owned land, in pieces of two tiles.
  List<Wild> fences(Set<int> plots) {
    final per = data.plotsPerSide;
    final side = data.plotSize;
    bool owned(int column, int row) =>
        column >= 0 &&
        row >= 0 &&
        column < per &&
        row < per &&
        plots.contains(row * per + column);
    final pieces = <Wild>[];
    void edge(int x, int y, {required bool alongX}) {
      for (var i = 0; i < side; i += 2) {
        pieces.add(
          alongX
              ? Wild('n_fenceX', x + i + 0.0, y + 0.0, -1)
              : Wild('n_fenceY', x + 0.0, y + i + 0.0, -1),
        );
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
          edge(x, y, alongX: true);
        }
        if (!owned(column - 1, row) && !(column > 0 && quarryLeft)) {
          edge(x, y, alongX: false);
        }
        if (!owned(column + 1, row)) {
          edge(x + side, y, alongX: false);
        }
        if (!owned(column, row + 1)) {
          edge(x, y + side, alongX: true);
        }
      }
    }
    return pieces;
  }
}
