/// The map as a Flame game: camera, taps and the building ghost. Drawing is in
/// [FarmMap]; the rules stay in the engine.
library;

import 'dart:math' as math;
import 'dart:ui';

import 'package:flame/game.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../art/atlas.dart';
import 'farm_map.dart';
import 'iso.dart';
import 'landscape.dart';
import 'scene.dart';

class FarmGame extends FlameGame {
  FarmGame({required GameData data, required this.scene, required this.moment})
    : map = FarmMap(data) {
    pauseWhenBackgrounded = true;
  }

  static const double minZoom = 0.32;
  static const double maxZoom = 1.7;

  final FarmMap map;
  FarmScene scene;
  Moment moment;

  /// True when an order on the board can be delivered.
  bool orderReady = false;

  /// The building in hand, and whether it may stand where it is.
  Ghost? ghost;
  bool ghostFits = false;

  Offset _glide = Offset.zero;
  Offset? _target;
  bool _placed = false;

  GameData get data => map.data;
  double get zoom => camera.viewfinder.zoom;

  @override
  Color backgroundColor() => const Color(0xFF9DB95C);

  @override
  Future<void> onLoad() async {
    await world.add(map);
  }

  @override
  void onGameResize(Vector2 size) {
    super.onGameResize(size);
    if (!_placed && size.x > 0) {
      _placed = true;
      camera.viewfinder.zoom = (size.x / 1150).clamp(0.5, 0.95);
      _look(isoPoint(11, 10.4));
    }
  }

  void show(FarmScene next) {
    scene = next;
    if (map.isLoaded) {
      map.arrange();
    }
  }

  void hold(Ghost? next, {bool fits = false}) {
    final hadMoving = ghost?.moving != next?.moving;
    ghost = next;
    ghostFits = fits;
    if (hadMoving && map.isLoaded) {
      map.arrange();
    }
  }

  // Camera.

  void _look(Offset at) {
    final limit = data.mapSize.toDouble();
    final x = at.dx.clamp(-limit * 58, limit * 58);
    final y = at.dy.clamp(-320.0, limit * 46);
    camera.viewfinder.position = Vector2(x.toDouble(), y.toDouble());
  }

  Offset get _center => camera.viewfinder.position.toOffset();

  void pan(Offset delta) {
    _target = null;
    _glide = Offset.zero;
    _look(_center - delta / zoom);
  }

  void fling(Offset velocity) {
    if (!moment.calm) {
      _glide = velocity;
    }
  }

  void zoomAt(double factor, Offset focal) {
    final before = toMap(focal);
    camera.viewfinder.zoom = (zoom * factor).clamp(minZoom, maxZoom);
    _look(_center + before - toMap(focal));
  }

  void zoomBy(double factor) => zoomAt(factor, Offset(size.x / 2, size.y / 2));

  /// Moves the camera to a tile.
  void goTo(double x, double y) {
    final at = isoPoint(x, y);
    if (moment.calm) {
      _look(at);
    } else {
      _target = at;
    }
  }

  @override
  void update(double dt) {
    super.update(dt);
    final target = _target;
    if (target != null) {
      final step = 1 - math.exp(-dt * 7);
      _look(Offset.lerp(_center, target, step)!);
      if ((target - _center).distance < 2) {
        _target = null;
      }
    } else if (_glide.distance > 12) {
      _look(_center - _glide * dt / zoom);
      _glide *= math.exp(-dt * 5);
    }
  }

  // Places.

  Offset toMap(Offset screen) =>
      _center + (screen - Offset(size.x / 2, size.y / 2)) / zoom;

  /// The tile under a point of the screen, or null outside the map.
  (int, int)? tileUnder(Offset screen) {
    final tile = tileAt(toMap(screen));
    final x = tile.dx.floor();
    final y = tile.dy.floor();
    final inside = x >= 0 && y >= 0 && x < data.mapSize && y < data.mapSize;
    return inside ? (x, y) : null;
  }

  /// The tile in the middle of the screen.
  (int, int) tileAtCenter() {
    final tile = tileAt(_center);
    return (tile.dx.floor(), tile.dy.floor());
  }

  /// The middle of a building on the map, for signs.
  Offset middleOf(int id) {
    for (final entry in scene.placed) {
      if (entry.id == id) {
        final half = data.building(entry.def).size / 2;
        return isoPoint(entry.x + half, entry.y + half);
      }
    }
    return _center;
  }

  void float(int? id, String text, String? icon) =>
      map.float(id == null ? _center : middleOf(id), text, icon);

  /// What lies under a point of the screen, the nearest thing first.
  MapHit? hitAt(Offset screen) {
    final point = toMap(screen);
    final byDepth = [
      for (final entry in scene.placed)
        if (entry.def != 'quarry') entry,
    ]..sort((a, b) => _depth(b).compareTo(_depth(a)));
    for (final entry in byDepth) {
      final def = data.building(entry.def);
      final frame = Art.shared.world[FarmMap.spriteOf(entry)];
      final height = def.isField || frame == null
          ? 6.0
          : math.max(6, -frame.offset.dy * 0.72).toDouble();
      final outline = blockOutline(
        entry.x.toDouble(),
        entry.y.toDouble(),
        def.size.toDouble(),
        height,
      );
      if (outline.contains(point)) {
        return HitPlaced(entry.id);
      }
    }
    if (scene.hasCaravan &&
        blockOutline(caravanStop.x, caravanStop.y, 1.5, 70).contains(point)) {
      return const HitCaravan();
    }
    final side = data.plotSize.toDouble();
    if (blockOutline(0, 0, side, 170).contains(point)) {
      return const HitQuarry();
    }
    final tile = tileUnder(screen);
    if (tile == null) {
      return null;
    }
    final (x, y) = tile;
    final plot = data.plotAt(x, y);
    return HitLand(x, y, plot, owned: scene.plots.contains(plot));
  }

  int _depth(Placed entry) => entry.x + entry.y + data.building(entry.def).size;
}
