/// Draws the farm: ground, buildings by depth, signs above them, weather and
/// the light of the hour.
library;

import 'dart:math' as math;
import 'dart:ui';

import 'package:flame/components.dart';
import 'package:flutter/painting.dart' show TextPainter, TextSpan, TextStyle;
import 'package:kamionka_rules/kamionka_rules.dart';

import '../art/atlas.dart';
import 'farm_game.dart';
import 'iso.dart';
import 'landscape.dart';
import 'scene.dart';

const Color _ink = Color(0xFF26313A);
const Color _glaze = Color(0xFFFDFEFA);
const Color _copper = Color(0xFFE08A2E);
const Color _leaf = Color(0xFF76B53C);

/// Buildings with a fire, and where their smoke starts: tile and height.
const Map<String, (double, double, double)> _chimneys = {
  'b_house1': (0.6, 0.8, 100),
  'b_house2': (0.52, 0.72, 124),
  'b_house3': (0.46, 0.52, 134),
  'b_bakery': (1.38, 0.5, 106),
  'b_kiln': (0.85, 0.85, 96),
  'b_smithy': (0.52, 0.55, 104),
};

/// Buildings that shine at night, and how far.
const Map<String, double> _lights = {
  'house': 120,
  'lantern': 130,
  'bakery': 90,
  'smithy': 110,
  'kiln': 100,
  'dairy': 60,
  'weaver': 60,
  'mill': 60,
};

/// Something that stands on the map, ready to draw.
class _Standing {
  const _Standing(this.depth, this.entry, this.wild) : animal = null;
  const _Standing.animal(this.depth, _Animal this.animal)
    : entry = null,
      wild = null;

  final double depth;
  final Placed? entry;
  final Wild? wild;
  final _Animal? animal;
}

/// An animal on the grass beside its house. It walks to and fro along one side.
class _Animal {
  const _Animal(this.sprite, this.x, this.y, this.seed, {required this.alongX});

  final String sprite;

  /// Middle of its walk, in tiles.
  final double x;
  final double y;
  final int seed;
  final bool alongX;
}

/// Who walks out of which house.
const Map<String, List<String>> _herds = {
  'coop': ['a_hen', 'a_henBrown', 'a_hen'],
  'goats': ['a_goat'],
  'fold': ['a_sheep', 'a_sheep'],
};

/// A sign that rises from a building, such as `+3` with an ear of wheat.
class _Floater {
  _Floater(this.at, this.text, this.icon);

  final Offset at;
  final String text;
  final String? icon;
  double age = 0;
}

class FarmMap extends Component with HasGameReference<FarmGame> {
  FarmMap(this.data) : landscape = Landscape(data);

  final GameData data;
  final Landscape landscape;

  final Paint _sprite = Paint()..filterQuality = FilterQuality.medium;
  final Paint _wild = Paint()..filterQuality = FilterQuality.medium;
  final Paint _glow = Paint()
    ..filterQuality = FilterQuality.medium
    ..blendMode = BlendMode.plus;
  final Paint _faded = Paint()
    ..filterQuality = FilterQuality.medium
    ..color = const Color(0xCCFFFFFF);
  final Map<String, TextPainter> _texts = {};
  final List<_Floater> _floaters = [];

  List<_Standing> _standing = [];
  List<Placed> _flat = [];
  List<Wild> _grass = [];
  Picture? _ground;
  String _groundKey = '';
  double _time = 0;
  bool _snowy = false;

  /// The sprite of a building at its level.
  static String spriteOf(Placed entry) {
    if (entry.level == 0) {
      return 'b_site';
    }
    return switch (entry.def) {
      'house' =>
        entry.level >= 7
            ? 'b_house3'
            : entry.level >= 3
            ? 'b_house2'
            : 'b_house1',
      'barn' => entry.level >= 4 ? 'b_barn2' : 'b_barn1',
      _ => 'b_${entry.def}',
    };
  }

  int _sizeOf(Placed entry) => data.building(entry.def).size;

  @override
  void onLoad() => arrange();

  /// Sorts everything again. Call when something was built, moved or bought.
  void arrange() {
    final scene = game.scene;
    final owned = scene.plots.toSet();
    final taken = <int>{};
    final standing = <_Standing>[];
    final flat = <Placed>[];
    for (final entry in scene.placed) {
      if (entry.def == 'quarry' || entry.id == game.ghost?.moving) {
        continue;
      }
      final size = _sizeOf(entry);
      for (var i = 0; i < size * size; i++) {
        taken.add((entry.y + i ~/ size) * data.mapSize + entry.x + i % size);
      }
      if (entry.def == 'field' || entry.def == 'path') {
        flat.add(entry);
      }
      if (entry.def != 'path') {
        standing.add(
          _Standing((entry.x + entry.y + size).toDouble(), entry, null),
        );
      }
    }
    final grass = <Wild>[];
    for (final wild in landscape.wilds) {
      final mine = owned.contains(wild.plot);
      if (wild.isFlat) {
        final tile =
            (wild.y + 0.5).floor() * data.mapSize + (wild.x + 0.5).floor();
        if (!mine || !taken.contains(tile)) {
          grass.add(wild);
        }
      } else if (!mine && !(scene.hasCaravan && _isAtStop(wild))) {
        standing.add(_Standing(wild.depth, null, wild));
      }
    }
    for (final entry in scene.placed) {
      if (_herds[entry.def] case final herd? when entry.level > 0) {
        standing.addAll(_letOut(entry, herd, owned, taken));
      }
    }
    if (scene.hasCaravan) {
      standing.add(_Standing(caravanStop.depth + 1, null, caravanStop));
    }
    for (final piece in landscape.fences(owned)) {
      standing.add(_Standing(piece.depth, null, piece));
    }
    standing.sort((a, b) => a.depth.compareTo(b.depth));
    _standing = standing;
    _flat = flat..sort((a, b) => (a.x + a.y).compareTo(b.x + b.y));
    _grass = grass;
  }

  /// Animals on the free side of their house, if there is one.
  List<_Standing> _letOut(
    Placed house,
    List<String> herd,
    Set<int> owned,
    Set<int> taken,
  ) {
    final size = _sizeOf(house);
    bool free(int x, int y) =>
        x < data.mapSize &&
        y < data.mapSize &&
        owned.contains(data.plotAt(x, y)) &&
        !taken.contains(y * data.mapSize + x);
    final sides = [for (var i = 0; i < size; i++) i];
    final alongX = sides.every((i) => free(house.x + i, house.y + size));
    if (!alongX && !sides.every((i) => free(house.x + size, house.y + i))) {
      return const [];
    }
    return [
      for (final (i, sprite) in herd.indexed)
        () {
          final across = size + 0.3 + i * 0.24;
          final x = house.x + (alongX ? size / 2 : across);
          final y = house.y + (alongX ? across : size / 2);
          return _Standing.animal(
            x + y + size / 2,
            _Animal(sprite, x, y, house.id * 7 + i * 3, alongX: alongX),
          );
        }(),
    ];
  }

  /// Trees that would grow through the wagon.
  bool _isAtStop(Wild wild) =>
      (wild.x - caravanStop.x - 0.6).abs() < 2 &&
      (wild.y - caravanStop.y - 0.6).abs() < 1.8;

  void float(Offset at, String text, String? icon) {
    final same = _floaters.where((f) => (f.at - at).distance < 60 && f.age < 1);
    _floaters.add(_Floater(at - Offset(0, same.length * 26), text, icon));
  }

  @override
  void update(double dt) {
    if (!game.moment.calm) {
      _time += dt;
    }
    for (final floater in _floaters) {
      floater.age += dt;
    }
    _floaters.removeWhere((floater) => floater.age > 1.7);
  }

  @override
  void render(Canvas canvas) {
    final view = game.camera.visibleWorldRect.inflate(20);
    final look = SeasonLook.all[game.moment.season]!;
    _wild.colorFilter = look.leaves;

    _snowy = look.snowy && Art.shared.hasSnow;
    final key = '${game.moment.season}-${game.scene.plots.join(',')}';
    if (key != _groundKey) {
      _groundKey = key;
      _ground?.dispose();
      _ground = landscape.paintGround(look, game.scene.plots.toSet());
    }
    canvas.drawPicture(_ground!);

    _paintQuarry(canvas);
    for (final entry in _flat) {
      _paintFlat(canvas, entry, view);
    }
    for (final thing in _standing) {
      _paintShadow(canvas, thing, view);
    }
    for (final wild in _grass) {
      _paintWild(canvas, wild, view);
    }
    _paintCloudShadows(canvas);
    final ghost = game.ghost;
    if (ghost != null) {
      _paintGrid(canvas, ghost);
    }
    _paintStanding(canvas, view, ghost);
    _paintLight(canvas, view);
    _paintPrices(canvas, view);
    if (ghost == null) {
      for (final entry in game.scene.placed) {
        _paintSign(canvas, entry, view);
      }
    }
    _paintWeather(canvas, view);
    _paintFloaters(canvas);
  }

  void _paintQuarry(Canvas canvas) {
    final level = game.scene.quarryLevel;
    final stage = level >= 6
        ? 2
        : level >= 3
        ? 1
        : 0;
    Art.shared
        .quarry(stage, snowy: _snowy)
        .draw(canvas, Offset.zero, _sprite);
  }

  /// The foot of a tree, in the middle of its tile.
  static const Offset _foot = Offset(0, tileHalfHeight);

  void _paintWild(Canvas canvas, Wild wild, Rect view) {
    final frame = Art.shared.thing(wild.sprite, snowy: _snowy);
    final at = isoPoint(wild.x, wild.y);
    if (view.overlaps((at + frame.offset) & frame.size)) {
      final grows =
          !wild.sprite.startsWith('n_fence') && wild.sprite != 'a_wagon';
      frame.drawScaled(canvas, at, grows ? _wild : _sprite, wild.size, _foot);
    }
  }

  /// What a thing throws on the grass. Drawn before everything that stands, so
  /// that no shadow lies on a wall.
  void _paintShadow(Canvas canvas, _Standing thing, Rect view) {
    final entry = thing.entry;
    final wild = thing.wild;
    final (String? name, Offset at, double size) = entry != null
        ? (
            entry.def == 'field' ? _cropSprite(entry) : spriteOf(entry),
            _anchor(entry),
            1.0,
          )
        : wild != null
        ? (wild.sprite, isoPoint(wild.x, wild.y), wild.size)
        : (thing.animal!.sprite, _placeOf(thing.animal!).$1, 1.0);
    final frame = Art.shared.shadows[name];
    if (frame != null &&
        view.overlaps(((at + frame.offset) & frame.size).inflate(20))) {
      frame.drawScaled(canvas, at, _sprite, size, _foot);
    }
  }

  Offset _anchor(Placed entry) =>
      isoPoint(entry.x.toDouble(), entry.y.toDouble());

  void _paintFlat(Canvas canvas, Placed entry, Rect view) {
    final name = entry.def == 'path'
        ? 'b_path'
        : entry.watered
        ? 'f_soilWet'
        : 'f_soil';
    final frame = Art.shared.thing(name, snowy: _snowy);
    final at = _anchor(entry);
    if (view.overlaps((at + frame.offset) & frame.size)) {
      frame.draw(canvas, at, _sprite);
    }
  }

  void _paintStanding(Canvas canvas, Rect view, Ghost? ghost) {
    var ghostDrawn = ghost == null;
    final ghostDepth = ghost == null ? 0 : ghost.x + ghost.y + ghost.def.size;
    for (final thing in _standing) {
      if (!ghostDrawn && thing.depth > ghostDepth) {
        _paintGhost(canvas, ghost!);
        ghostDrawn = true;
      }
      final wild = thing.wild;
      final animal = thing.animal;
      if (animal != null) {
        _paintAnimal(canvas, animal, view);
      } else if (wild != null) {
        _paintWild(canvas, wild, view);
      } else {
        _paintBuilding(canvas, thing.entry!, view);
      }
    }
    if (!ghostDrawn) {
      _paintGhost(canvas, ghost!);
    }
  }

  void _paintBuilding(Canvas canvas, Placed entry, Rect view) {
    final at = _anchor(entry);
    if (entry.def == 'field') {
      final crop = _cropSprite(entry);
      if (crop != null) {
        final frame = Art.shared.thing(crop, snowy: _snowy);
        if (view.overlaps((at + frame.offset) & frame.size)) {
          frame.draw(canvas, at, _sprite);
        }
      }
      return;
    }
    final name = spriteOf(entry);
    final frame = Art.shared.thing(name, snowy: _snowy);
    if (!view.overlaps(((at + frame.offset) & frame.size).inflate(60))) {
      return;
    }
    frame.draw(canvas, at, _sprite);
    if (name == 'b_mill') {
      _paintSails(canvas, at, entry);
    }
    final chimney = _chimneys[name];
    if (chimney != null && (entry.def == 'house' || _isWorking(entry))) {
      _paintSmoke(canvas, at + isoPoint(chimney.$1, chimney.$2, chimney.$3));
    }
  }

  /// Walks, stops to pick at the grass, and turns back. Gives the place and
  /// the speed of the walk.
  (Offset, double) _placeOf(_Animal animal) {
    final phase = _time * 0.16 + animal.seed * 1.7;
    final way = math.sin(phase) + math.sin(phase * 3) / 4;
    final speed = math.cos(phase) + math.cos(phase * 3) * 0.75;
    final at = animal.alongX
        ? isoPoint(animal.x + way * 0.72, animal.y)
        : isoPoint(animal.x, animal.y + way * 0.72);
    return (at, speed);
  }

  void _paintAnimal(Canvas canvas, _Animal animal, Rect view) {
    final (at, speed) = _placeOf(animal);
    if (!view.contains(at)) {
      return;
    }
    final toRight = (speed > 0) == animal.alongX;
    final step = speed.abs() > 0.25 ? math.sin(_time * 9).abs() * 1.3 : 0.0;
    canvas
      ..save()
      ..translate(at.dx, at.dy - step)
      ..scale(toRight ? 1 : -1, 1);
    Art.shared.world[animal.sprite]!.draw(canvas, Offset.zero, _sprite);
    canvas.restore();
  }

  bool _isWorking(Placed entry) =>
      !game.scene.isOwn || entry.jobs.any((job) => job.end > game.moment.now);

  String? _cropSprite(Placed entry) {
    final crop = entry.crop;
    if (crop == null) {
      return null;
    }
    if (!game.scene.isOwn) {
      return entry.id.isEven ? 'c_${crop}_ripe' : 'c_${crop}_mid';
    }
    final whole = entry.readyAt - entry.plantedAt;
    final passed = game.moment.now - entry.plantedAt;
    if (passed >= whole) {
      return 'c_${crop}_ripe';
    }
    return passed * 2 < whole ? 'f_sprout' : 'c_${crop}_mid';
  }

  void _paintSails(Canvas canvas, Offset at, Placed entry) {
    final speed = _isWorking(entry) ? 0.9 : 0.12;
    final hub = at + isoPoint(1, 1, 83);
    canvas
      ..save()
      ..translate(hub.dx, hub.dy)
      ..scale(1, 0.87)
      ..rotate(_time * speed);
    Art.shared.world['a_sails']!.draw(canvas, Offset.zero, _sprite);
    canvas.restore();
  }

  void _paintSmoke(Canvas canvas, Offset at) {
    if (game.moment.calm) {
      return;
    }
    final paint = Paint();
    for (var i = 0; i < 5; i++) {
      final phase = (_time * 0.16 + i / 5) % 1;
      paint.color = const Color(0xFFF3F1EC)
          .withValues(alpha: 0.42 * (1 - phase) * math.min(1.0, phase * 6));
      canvas.drawCircle(
        at + Offset(math.sin(phase * 5 + i) * 5 + phase * 16, -phase * 58),
        4 + phase * 11,
        paint,
      );
    }
  }

  void _paintCloudShadows(Canvas canvas) {
    final paint = Paint()
      ..color = const Color(0x14202A4A)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 40);
    for (var i = 0; i < 3; i++) {
      final x = ((_time * 14 + i * 1500) % 4400) - 2200;
      canvas.drawOval(
        Rect.fromCenter(
          center: Offset(x, i * 420.0 + 100),
          width: 620,
          height: 230,
        ),
        paint,
      );
    }
  }

  // Building mode.

  void _paintGrid(Canvas canvas, Ghost ghost) {
    final line = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1
      ..color = const Color(0x55FFFFFF);
    final side = data.plotSize;
    for (final plot in game.scene.plots) {
      final x = (plot % data.plotsPerSide) * side.toDouble();
      final y = (plot ~/ data.plotsPerSide) * side.toDouble();
      for (var i = 0; i <= side; i++) {
        canvas
          ..drawLine(isoPoint(x + i, y), isoPoint(x + i, y + side), line)
          ..drawLine(isoPoint(x, y + i), isoPoint(x + side, y + i), line);
      }
    }
  }

  void _paintGhost(Canvas canvas, Ghost ghost) {
    final fits = game.ghostFits;
    final color = fits ? const Color(0xFF4F7F2A) : const Color(0xFFB23A2A);
    final size = ghost.def.size.toDouble();
    final area = tileRect(ghost.x.toDouble(), ghost.y.toDouble(), size, size);
    canvas
      ..drawPath(area, Paint()..color = color.withValues(alpha: 0.42))
      ..drawPath(
        area,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 4
          ..color = _glaze,
      )
      ..drawPath(
        area,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..color = color,
      );
    if (!fits) {
      final a = isoPoint(ghost.x + size, ghost.y.toDouble());
      final b = isoPoint(ghost.x.toDouble(), ghost.y + size);
      final cross = Paint()
        ..strokeWidth = 4
        ..color = color;
      canvas
        ..drawLine(a, b, cross)
        ..drawLine(
          isoPoint(ghost.x.toDouble(), ghost.y.toDouble()),
          isoPoint(ghost.x + size, ghost.y + size),
          cross,
        );
    }
    final at = isoPoint(ghost.x.toDouble(), ghost.y.toDouble());
    final moving = ghost.moving == null
        ? null
        : game.scene.placed.where((e) => e.id == ghost.moving).firstOrNull;
    final name = ghost.def.isField
        ? 'f_soil'
        : moving != null
        ? spriteOf(moving)
        : 'b_${ghost.def.id}';
    Art.shared.world[name]?.draw(canvas, at, _faded);
  }

  // Signs.

  TextPainter _text(String text, double size, Color color) =>
      _texts.putIfAbsent('$text|$size|${color.toARGB32()}', () {
        if (_texts.length > 300) {
          _texts.clear();
        }
        return TextPainter(
          text: TextSpan(
            text: text,
            style: TextStyle(
              fontFamily: 'Podkova',
              fontSize: size,
              fontWeight: FontWeight.w700,
              color: color,
            ),
          ),
          textDirection: TextDirection.ltr,
        )..layout();
      });

  /// Signs keep their size on the screen when the map is far away.
  double get _signScale => (1 / game.zoom).clamp(0.8, 1.9);

  static final Paint _softShade = Paint()
    ..color = const Color(0x59213026)
    ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 3);

  void _paintBubble(Canvas canvas, Offset at, String icon, int seed) {
    final bob = game.moment.calm ? 0.0 : math.sin(_time * 2.6 + seed) * 3;
    canvas
      ..save()
      ..translate(at.dx, at.dy + bob)
      ..scale(_signScale);
    const radius = 22.0;
    const center = Offset(0, -radius - 11);
    final bubble = Path.combine(
      PathOperation.union,
      Path()..addOval(Rect.fromCircle(center: center, radius: radius)),
      Path()..addPolygon(const [
        Offset(-9, -radius + 7),
        Offset(0, 0),
        Offset(9, -radius + 7),
      ], true),
    );
    canvas
      ..drawPath(bubble.shift(const Offset(0, 2.5)), _softShade)
      ..drawPath(bubble, Paint()..color = _glaze);
    Art.shared.ui[icon]?.drawIn(
      canvas,
      Rect.fromCenter(center: center, width: 34, height: 34),
      _sprite,
    );
    canvas.restore();
  }

  void _paintBar(Canvas canvas, Offset at, double share, Color color) {
    canvas
      ..save()
      ..translate(at.dx, at.dy)
      ..scale(_signScale);
    final shell = RRect.fromLTRBR(-27, -6, 27, 6, const Radius.circular(6));
    canvas
      ..drawRRect(shell.shift(const Offset(0, 2)), _softShade)
      ..drawRRect(shell, Paint()..color = _glaze)
      ..drawRRect(
        shell.deflate(2),
        Paint()..color = _ink.withValues(alpha: 0.28),
      )
      ..drawRRect(
        RRect.fromLTRBR(
          -25,
          -4,
          -25 + 50 * share.clamp(0.1, 1),
          4,
          const Radius.circular(4),
        ),
        Paint()..color = color,
      )
      ..restore();
  }

  void _paintSign(Canvas canvas, Placed entry, Rect view) {
    final def = data.building(entry.def);
    if (def.isDecor || entry.def == 'quarry') {
      return;
    }
    final at = _anchor(entry) + Offset(0, def.size * tileHalfHeight);
    if (!view.contains(at)) {
      return;
    }
    if (!game.scene.isOwn) {
      if (game.scene.openSpots.contains(entry.id)) {
        final icon = def.isField ? 'ui_water' : 'ui_polish';
        _paintBubble(canvas, at - Offset(0, def.isField ? 14 : 62), icon, 0);
      }
      return;
    }
    final now = game.moment.now;
    if (entry.isBuilding) {
      final whole = entry.buildEnd - entry.buildStart;
      final share = whole <= 0 ? 1.0 : (now - entry.buildStart) / whole;
      _paintBubble(canvas, at - const Offset(0, 72), 'ui_build', entry.id);
      _paintBar(canvas, at - const Offset(0, 62), share, _copper);
    } else if (def.isField && entry.crop != null) {
      if (entry.readyAt <= now) {
        _paintBubble(
          canvas,
          at - const Offset(0, 24),
          'item_${entry.crop}',
          entry.id,
        );
      } else {
        final whole = entry.readyAt - entry.plantedAt;
        _paintBar(
          canvas,
          at + const Offset(0, 30),
          (now - entry.plantedAt) / whole,
          _leaf,
        );
      }
    } else if (def.isWorkshop && entry.jobs.isNotEmpty) {
      final job = entry.jobs.first;
      if (job.end <= now) {
        final output = data.recipe(def.id, job.recipe).outputs.keys.first;
        _paintBubble(
          canvas,
          at - const Offset(0, 72),
          'item_$output',
          entry.id,
        );
      } else {
        _paintBar(
          canvas,
          at - const Offset(0, 78),
          (now - job.start) / (job.end - job.start),
          _copper,
        );
      }
    } else if (def.id == 'board' && game.orderReady) {
      _paintBubble(canvas, at - const Offset(0, 66), 'ui_orders', entry.id);
    }
  }

  void _paintPrices(Canvas canvas, Rect view) {
    final price = game.scene.plotPrice;
    if (price == null || game.ghost != null) {
      return;
    }
    final side = data.plotSize;
    for (var plot = 0; plot < data.plotsPerSide * data.plotsPerSide; plot++) {
      if (plot == data.quarryPlot || game.scene.plots.contains(plot)) {
        continue;
      }
      final at = isoPoint(
        (plot % data.plotsPerSide + 0.5) * side,
        (plot ~/ data.plotsPerSide + 0.5) * side,
      );
      if (!view.contains(at)) {
        continue;
      }
      final label = _text('$price', 18, _ink);
      final width = label.width + 56;
      final plate = RRect.fromRectAndRadius(
        Rect.fromCenter(center: Offset.zero, width: width, height: 40),
        const Radius.circular(20),
      );
      canvas
        ..save()
        ..translate(at.dx, at.dy)
        ..scale(_signScale)
        ..drawRRect(plate.shift(const Offset(0, 3)), _softShade)
        ..drawRRect(plate, Paint()..color = _glaze);
      Art.shared.ui['ui_coin']!.drawIn(
        canvas,
        Rect.fromLTWH(-width / 2 + 8, -14, 28, 28),
        _sprite,
      );
      label.paint(canvas, Offset(-width / 2 + 41, -label.height / 2));
      canvas.restore();
    }
  }

  void _paintFloaters(Canvas canvas) {
    for (final floater in _floaters) {
      final rise = game.moment.calm ? 20.0 : floater.age * 42;
      final at = floater.at - Offset(0, 60 + rise);
      final scale =
          _signScale * (floater.age < 0.15 ? 0.6 + floater.age * 2.7 : 1);
      final halo = _text(floater.text, 22, _glaze);
      final label = _text(floater.text, 22, _ink);
      canvas
        ..save()
        ..translate(at.dx, at.dy)
        ..scale(scale);
      final left = -(label.width + 26) / 2;
      final icon = floater.icon;
      if (icon != null) {
        Art.shared.ui[icon]?.drawIn(
          canvas,
          Rect.fromLTWH(left - 4, -15, 30, 30),
          _sprite,
        );
      }
      for (final shift in const [
        Offset(-1.5, 0),
        Offset(1.5, 0),
        Offset(0, -1.5),
        Offset(0, 1.5),
      ]) {
        halo.paint(canvas, Offset(left + 29, -halo.height / 2) + shift);
      }
      label.paint(canvas, Offset(left + 29, -label.height / 2));
      canvas.restore();
    }
  }

  // Light and weather.

  /// 0 by day, 1 at night, with an hour and a half of dusk and dawn.
  double get _night {
    final hour = game.moment.hour;
    if (hour >= 21 || hour < 4.5) {
      return 1;
    }
    if (hour >= 19.5) {
      return (hour - 19.5) / 1.5;
    }
    if (hour < 6) {
      return 1 - (hour - 4.5) / 1.5;
    }
    return 0;
  }

  void _paintLight(Canvas canvas, Rect view) {
    final night = _night;
    final dull = switch (game.moment.weather) {
      'storm' => 0.24,
      'rain' => 0.14,
      'cloud' || 'fog' => 0.07,
      _ => 0.0,
    };
    if (dull > 0) {
      canvas.drawRect(
        view,
        Paint()..color = const Color(0xFF3A4766).withValues(alpha: dull),
      );
    }
    if (night == 0) {
      return;
    }
    canvas.drawRect(
      view,
      Paint()
        ..blendMode = BlendMode.multiply
        ..color = Color.lerp(
          const Color(0xFFFFFFFF),
          const Color(0xFF7484BE),
          night,
        )!,
    );
    _glow.color = Color.fromRGBO(255, 255, 255, night);
    for (final entry in game.scene.placed) {
      final reach = _lights[entry.def];
      if (reach == null || entry.level == 0) {
        continue;
      }
      final anchor = _anchor(entry);
      final panes = Art.shared.lights[spriteOf(entry)];
      if (panes != null &&
          view.overlaps((anchor + panes.offset) & panes.size)) {
        panes.draw(canvas, anchor, _glow);
      }
      final size = _sizeOf(entry);
      final at =
          anchor + Offset(0, size * tileHalfHeight - (size == 1 ? 52 : 14));
      if (!view.inflate(reach).contains(at)) {
        continue;
      }
      canvas.drawCircle(
        at,
        reach,
        Paint()
          ..blendMode = BlendMode.plus
          ..shader = Gradient.radial(
            at,
            reach,
            [
              const Color(0xFFFFB65C).withValues(alpha: 0.34 * night),
              const Color(0xFFFFA23C).withValues(alpha: 0.12 * night),
              const Color(0x00FFA23C),
            ],
            const [0, 0.45, 1],
          ),
      );
    }
  }

  void _paintWeather(Canvas canvas, Rect view) {
    final weather = game.moment.weather;
    if (weather == 'fog') {
      canvas.drawRect(view, Paint()..color = const Color(0x30F1F4F4));
      return;
    }
    if (game.moment.calm || weather == 'sun' || weather == 'cloud') {
      return;
    }
    final snow = weather == 'snow';
    final paint = Paint()
      ..strokeCap = StrokeCap.round
      ..strokeWidth = 1.5 / game.zoom
      ..color = snow ? const Color(0xE6FFFFFF) : const Color(0x88DCE8F4);
    final count = snow ? 110 : 150;
    for (var i = 0; i < count; i++) {
      final seed = i * 0.61803398875;
      final fall = snow ? 0.07 + (i % 5) * 0.012 : 0.95 + (i % 7) * 0.06;
      final y = (seed * 7.3 + _time * fall) % 1;
      final x =
          (seed + (snow ? math.sin(_time * 0.5 + i) * 0.015 : y * -0.07)) % 1;
      final at = Offset(view.left + x * view.width, view.top + y * view.height);
      if (snow) {
        canvas.drawCircle(at, (1.4 + i % 3) / game.zoom, paint);
      } else {
        canvas.drawLine(at, at + Offset(-3, 15) / game.zoom, paint);
      }
    }
  }
}
