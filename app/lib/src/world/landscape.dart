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
    this.leaves = const {},
    this.light = const Color(0xFFE4F08A),
    this.dark = const Color(0xFF3F6A2A),
  });

  /// Snow lies on the ground, the roofs and the trees.
  final bool snowy;

  /// Tint of the meadow, null for the rendered colours.
  final ColorFilter? grass;

  /// Tint of trees and bushes, by the start of the name of the sprite.
  final Map<String, ColorFilter> leaves;

  /// Large soft patches that keep the meadow from looking tiled.
  final Color light;
  final Color dark;

  ColorFilter? tintOf(String sprite) {
    if (sprite.startsWith('n_grass') || sprite == 'n_meadow') {
      return grass;
    }
    for (final MapEntry(:key, :value) in leaves.entries) {
      if (sprite.startsWith(key)) {
        return value;
      }
    }
    return null;
  }

  /// Turns greens by how green they are, so that stone and bark keep their
  /// colour: [red] is added to the red and [less] taken from the green.
  static ColorFilter _turned(double red, double less) => ColorFilter.matrix([
    ...[1, red, -red, 0, 0],
    ...[0, 1 - less, less, 0, 0],
    ...[0, 0, 1, 0, 0],
    ...[0, 0, 0, 1, 0],
  ]);

  static final Map<String, SeasonLook> all = {
    'spring': const SeasonLook(),
    'summer': SeasonLook(
      grass: _turned(0.13, 0.05),
      light: const Color(0xFFF3EC8C),
    ),
    'autumn': SeasonLook(
      grass: _turned(0.3, 0.1),
      leaves: {
        'n_oak2': _turned(0.72, 0.12),
        'n_oak': _turned(1.05, 0.34),
        'n_birch': _turned(0.6, 0.06),
        'n_bush': _turned(0.95, 0.42),
      },
      light: const Color(0xFFF2D27A),
      dark: const Color(0xFF7A5A26),
    ),
    'winter': const SeasonLook(
      snowy: true,
      light: Color(0xFFFFFFFF),
      dark: Color(0xFF9DB4CC),
    ),
  };
}

/// A round patch of [color] that fades to nothing at its edge.
void paintSoft(Canvas canvas, Offset center, Size size, Color color) => canvas
  ..save()
  ..translate(center.dx, center.dy)
  ..scale(size.width / 2, size.height / 2)
  ..drawCircle(
    Offset.zero,
    1,
    Paint()
      ..shader = Gradient.radial(
        Offset.zero,
        1,
        [
          color,
          color.withValues(alpha: color.a * 0.72),
          color.withValues(alpha: color.a * 0.24),
          color.withValues(alpha: 0),
        ],
        const [0, 0.35, 0.7, 1],
      ),
  )
  ..restore();

/// Something that grows wild.
class Wild {
  const Wild(
    this.sprite,
    this.x,
    this.y,
    this.plot, {
    this.size = 1,
    this.rank = 1,
  });

  final String sprite;
  final double x;
  final double y;

  /// The plot it stands on, -1 outside the farm.
  final int plot;

  /// Trees of one kind are not all of one height.
  final double size;

  /// How far in front of its corner it stands: a fence behind the farm comes
  /// before the houses, a fence in front of it after them.
  final double rank;

  double get depth => x + y + rank;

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
    const grass = [
      ...['n_grassA', 'n_grassB', 'n_meadow', 'n_grassA', 'n_grassB'],
      ...['n_meadow', 'n_grassA', 'n_pebbles'],
    ];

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

    void patch(double spread, double strength) {
      final center = Offset(
        area.left + rng.next() * area.width,
        area.top + rng.next() * area.height,
      );
      final wide = spread * (0.8 + rng.next());
      final color = rng.chance(0.5) ? look.light : look.dark;
      paintSoft(
        canvas,
        center,
        Size(wide, wide * (0.4 + rng.next() * 0.2)),
        color.withValues(alpha: strength * (0.6 + rng.next() * 0.8)),
      );
    }

    for (var i = 0; i < 90; i++) {
      patch(760, 0.16);
    }
    for (var i = 0; i < 210; i++) {
      patch(250, 0.13);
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
    final opacity = look.snowy ? 0.6 : 1.0;
    final edge = groundPaint(Ground.road)
      ..style = PaintingStyle.stroke
      ..strokeJoin = StrokeJoin.round
      ..color = Color.fromRGBO(255, 255, 255, opacity * 0.22);
    for (final width in const [20.0, 14.0, 9.0, 4.0]) {
      canvas.drawPath(road, edge..strokeWidth = width);
    }
    canvas.drawPath(
      road,
      groundPaint(Ground.road)..color = Color.fromRGBO(255, 255, 255, opacity),
    );
    final rut = Paint()
      ..style = PaintingStyle.stroke
      ..strokeJoin = StrokeJoin.round
      ..color = const Color(0x145B4526);
    for (final at in [size + 0.74, size + 1.18]) {
      final track = Path()
        ..addPolygon([
          for (var v = -9.0; v < at; v += 0.8) isoPoint(at + sway() / 5, v),
          for (var v = at; v > -9; v -= 0.8) isoPoint(v, at + sway() / 5),
        ], false);
      for (final width in const [10.0, 7.0, 4.0]) {
        canvas.drawPath(track, rut..strokeWidth = width);
      }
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
    final stripe = Paint()..color = look.light.withValues(alpha: 0.09);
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
    void edge(int x, int y, {required bool alongX, bool inFront = false}) {
      final rank = inFront ? 1.1 : 0.5;
      for (var i = 0; i < side; i += 2) {
        pieces.add(
          alongX
              ? Wild('n_fenceX', x + i + 0.0, y + 0.0, -1, rank: rank)
              : Wild('n_fenceY', x + 0.0, y + i + 0.0, -1, rank: rank),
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
          edge(x + side, y, alongX: false, inFront: true);
        }
        if (!owned(column, row + 1)) {
          edge(x, y + side, alongX: true, inFront: true);
        }
      }
    }
    return pieces;
  }
}
