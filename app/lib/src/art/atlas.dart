/// Sprite sheets drawn by `tools/art` and a widget that shows one sprite.
library;

import 'dart:convert';
import 'dart:ui' as engine;

import 'package:flutter/widgets.dart';

/// Surfaces of the ground and of the interface; the names are those of the files.
enum Ground { meadow, snow, road, boards, slate }

/// One picture of a sheet.
class Frame {
  const Frame(this.image, this.source, this.offset, this.size);

  final engine.Image image;

  /// Where it lies in the sheet, in pixels.
  final Rect source;

  /// Its top left corner from the anchor, in map units.
  final Offset offset;

  /// Its size in map units.
  final Size size;

  /// Draws the picture with its anchor on [anchor].
  void draw(Canvas canvas, Offset anchor, Paint paint) =>
      canvas.drawImageRect(image, source, (anchor + offset) & size, paint);

  /// Draws the picture larger or smaller around [foot], a point in map units
  /// from the anchor.
  void drawScaled(
    Canvas canvas,
    Offset anchor,
    Paint paint,
    double scale,
    Offset foot,
  ) => canvas.drawImageRect(
    image,
    source,
    (anchor + foot + (offset - foot) * scale) & (size * scale),
    paint,
  );

  /// Draws the picture into [target].
  void drawIn(Canvas canvas, Rect target, Paint paint) =>
      canvas.drawImageRect(image, source, target, paint);
}

/// Every sprite of the game.
class Art {
  Art._(this._bundle, this.world, this.ui, this.quarries, this.grounds);

  static late Art shared;

  final AssetBundle _bundle;

  /// Things of the map: `b_` buildings, `c_` crops, `f_` fields, `n_` nature,
  /// `a_` animals and moving parts.
  final Map<String, Frame> world;

  /// Things of the interface: `item_`, `ui_`, `rock_` and `face_`.
  final Map<String, Frame> ui;

  /// The quarry in its three stages.
  final List<Frame> quarries;

  /// Surfaces that go on without a seam, two pixels to a unit.
  final Map<Ground, engine.Image> grounds;

  /// What things throw on the ground, by the names of [world].
  late final Map<String, Frame> shadows;

  /// Windows and fires on black, by the names of [world].
  late final Map<String, Frame> lights;

  /// The same things under snow, once winter has asked for them.
  Map<String, Frame>? _snowy;
  List<Frame>? _snowyQuarries;
  bool _asked = false;

  static Future<void> load(AssetBundle bundle) async {
    final world = _sheet(bundle, 'world');
    final icons = _sheet(bundle, 'ui');
    final shadows = _sheet(bundle, 'shadow');
    final lights = _sheet(bundle, 'glow');
    final quarries = _quarries(bundle, winter: false);
    final grounds = [
      for (final ground in Ground.values) _image(bundle, ground.name),
    ];
    shared =
        Art._(bundle, await world, await icons, await quarries, {
            for (final ground in Ground.values)
              ground: await grounds[ground.index],
          })
          ..shadows = await shadows
          ..lights = await lights;
  }

  /// Fetches the pictures under snow, the first time winter comes. True when
  /// they are there.
  bool get hasSnow {
    if (!_asked) {
      _asked = true;
      Future.wait([
        _sheet(_bundle, 'winter').then((sheet) => _snowy = sheet),
        _quarries(_bundle, winter: true).then((all) => _snowyQuarries = all),
      ]).ignore();
    }
    return _snowy != null && _snowyQuarries != null;
  }

  /// A thing of the map, under snow if it has such a picture.
  Frame thing(String name, {bool snowy = false}) =>
      (snowy ? _snowy![name] : null) ?? world[name]!;

  Frame quarry(int stage, {bool snowy = false}) =>
      (snowy ? _snowyQuarries! : quarries)[stage];

  static Future<List<Frame>> _quarries(
    AssetBundle bundle, {
    required bool winter,
  }) async {
    final json = jsonDecode(
      await bundle.loadString('assets/art/quarry.json'),
    ) as Map<String, dynamic>;
    final scale = (json['scale'] as num).toDouble();
    final stages = json['stages'] as Map<String, dynamic>;
    return [
      for (final entry in stages.entries)
        if (entry.key.startsWith('winter') == winter)
          _stage(await _image(bundle, entry.key), scale, _row(entry.value)),
    ];
  }

  static List<double> _row(Object? json) => [
    for (final value in json! as List) (value as num).toDouble(),
  ];

  static Frame _stage(engine.Image image, double scale, List<double> row) =>
      Frame(
        image,
        Rect.fromLTWH(0, 0, row[0], row[1]),
        Offset(row[2], row[3]),
        Size(row[0] / scale, row[1] / scale),
      );

  static Future<engine.Image> _image(AssetBundle bundle, String name) async {
    final bytes = await bundle.load('assets/art/$name.webp');
    final codec = await engine.instantiateImageCodec(
      bytes.buffer.asUint8List(),
    );
    return (await codec.getNextFrame()).image;
  }

  static Future<Map<String, Frame>> _sheet(
    AssetBundle bundle,
    String name,
  ) async {
    final image = await _image(bundle, name);
    final json = jsonDecode(
      await bundle.loadString('assets/art/$name.json'),
    ) as Map<String, dynamic>;
    final scale = (json['scale'] as num).toDouble();
    return {
      for (final entry in (json['frames'] as Map<String, dynamic>).entries)
        entry.key: _frame(image, scale, _row(entry.value)),
    };
  }

  static Frame _frame(engine.Image image, double scale, List<double> row) =>
      Frame(
        image,
        Rect.fromLTWH(row[0], row[1], row[2], row[3]),
        Offset(row[4], row[5]),
        Size(row[2] / scale, row[3] / scale),
      );
}

/// A paint that covers a shape with a surface, as large as it is on the map.
Paint groundPaint(Ground ground) => Paint()
  ..shader = ImageShader(
    Art.shared.grounds[ground]!,
    TileMode.repeated,
    TileMode.repeated,
    Matrix4.diagonal3Values(0.5, 0.5, 1).storage,
    filterQuality: FilterQuality.medium,
  );

/// Shows one sprite of the interface or of the map. It is decoration: the text
/// next to it carries the meaning, so screen readers skip it.
class SpriteView extends StatelessWidget {
  const SpriteView(this.name, {this.size = 32, this.dimmed = false, super.key});

  final String name;
  final double size;

  /// Drawn as a shadow of itself, for things that are not available yet.
  final bool dimmed;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: CustomPaint(
      size: Size.square(size),
      painter: _SpritePainter(
        Art.shared.ui[name] ?? Art.shared.world[name],
        dimmed,
      ),
    ),
  );
}

class _SpritePainter extends CustomPainter {
  const _SpritePainter(this.frame, this.dimmed);

  static const ColorFilter _shadow = ColorFilter.matrix([
    ...[0.2, 0.2, 0.2, 0, 90],
    ...[0.2, 0.2, 0.2, 0, 95],
    ...[0.2, 0.2, 0.2, 0, 105],
    ...[0, 0, 0, 0.55, 0],
  ]);

  final Frame? frame;
  final bool dimmed;

  @override
  void paint(Canvas canvas, Size size) {
    final frame = this.frame;
    if (frame == null) {
      return;
    }
    final fitted = applyBoxFit(BoxFit.contain, frame.source.size, size);
    final target = Alignment.center.inscribe(
      fitted.destination,
      Offset.zero & size,
    );
    final paint = Paint()..filterQuality = FilterQuality.medium;
    if (dimmed) {
      paint.colorFilter = _shadow;
    }
    frame.drawIn(canvas, target, paint);
  }

  @override
  bool shouldRepaint(_SpritePainter old) =>
      old.frame != frame || old.dimmed != dimmed;
}
