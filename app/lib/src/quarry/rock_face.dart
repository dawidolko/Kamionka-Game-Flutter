/// The rock face as a board: shows groups, takes strikes by touch, mouse or
/// keys, and plays the waves of breaking and falling.
library;

import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../art/atlas.dart';
import '../text/strings.dart';
import '../ui/theme.dart';

class RockFace extends StatefulWidget {
  const RockFace({
    required this.face,
    required this.marks,
    required this.calm,
    required this.t,
    required this.group,
    required this.onStrike,
    required this.onSound,
    super.key,
  });

  final QuarryFace face;

  /// Signs on the rocks for telling them apart without colours.
  final bool marks;
  final bool calm;
  final Strings t;

  /// Cells that would break together with one cell.
  final Set<int> Function(int cell) group;
  final ValueChanged<int> onStrike;
  final void Function(String name) onSound;

  @override
  State<RockFace> createState() => RockFaceState();
}

class RockFaceState extends State<RockFace>
    with SingleTickerProviderStateMixin {
  static const double _breakTime = 0.17;
  static const double _fallTime = 0.26;

  late final Ticker _ticker = createTicker(_onFrame);
  final FocusNode _focus = FocusNode(debugLabel: 'rock face');

  /// The face as drawn; it lags behind the engine while a strike plays.
  late List<String> _cells = List.of(widget.face.cells);
  List<StrikeStep> _steps = [];
  int _step = 0;
  double _stepTime = 0;
  Duration _last = Duration.zero;
  final List<_Chip> _chips = [];
  int _broken = 0;
  int _frame = 0;

  int? _hover;
  int _cursor = 0;
  bool _focused = false;

  @override
  void initState() {
    super.initState();
    _cursor = _cells.length ~/ 2;
  }

  @override
  void dispose() {
    _ticker.dispose();
    _focus.dispose();
    super.dispose();
  }

  /// Shows the face of the engine at once.
  void reset() => setState(() {
    _steps = [];
    _chips.clear();
    _cells = List.of(widget.face.cells);
  });

  /// Plays [result] starting from the cells [before] the strike.
  void play(List<String> before, StrikeResult result) {
    widget.onSound('strike');
    if (widget.calm) {
      reset();
      setState(() => _broken = result.rocksBroken);
      return;
    }
    setState(() {
      _cells = before;
      _steps = result.steps;
      _step = 0;
      _stepTime = 0;
      _broken = 0;
      _hover = null;
      _startStep();
    });
    _last = Duration.zero;
    if (_ticker.isActive) {
      _ticker.stop();
    }
    _ticker.start();
  }

  void _startStep() {
    final step = _steps[_step];
    _broken += step.broken.length;
    if (step.broken.values.contains(kegCell)) {
      widget.onSound('keg');
    } else if (step.isSlide) {
      widget.onSound('slide');
    } else if (step.broken.length >= 4) {
      widget.onSound('crumble');
    }
    final random = math.Random(_step * 31 + step.broken.length);
    for (final cell in step.broken.entries) {
      for (var i = 0; i < 4; i++) {
        _chips.add(
          _Chip(
            Offset(
              cell.key % widget.face.width + 0.5,
              cell.key ~/ widget.face.width + 0.5,
            ),
            Offset(random.nextDouble() * 5 - 2.5, -1 - random.nextDouble() * 4),
            _dust[cell.value] ?? const Color(0xFFB9B2A6),
          ),
        );
      }
    }
  }

  static const Map<String, Color> _dust = {
    'rubble': Color(0xFF9AA0A8),
    'gravel': Color(0xFFC9B48C),
    'clay': Color(0xFFB8653B),
    'flint': Color(0xFF3E4655),
    'limestone': Color(0xFFEDE6D2),
    'ironOre': Color(0xFF93432E),
    'copperOre': Color(0xFF3E9480),
    'agate': Color(0xFFE08A5B),
    'amethyst': Color(0xFF8D62B8),
    'keg': Color(0xFFF0BE4B),
  };

  void _onFrame(Duration elapsed) {
    final dt = math.min(0.05, (elapsed - _last).inMicroseconds / 1e6);
    _last = elapsed;
    setState(() {
      _frame++;
      for (final chip in _chips) {
        chip.move(dt);
      }
      _chips.removeWhere((chip) => chip.age > 0.7);
      if (_step < _steps.length) {
        _stepTime += dt;
        if (_stepTime >= _breakTime + _fallTime) {
          _finishStep();
        }
      } else if (_chips.isEmpty) {
        _ticker.stop();
      }
    });
  }

  void _finishStep() {
    _settle(_steps[_step]);
    _step++;
    _stepTime = 0;
    if (_step < _steps.length) {
      _startStep();
    } else {
      _steps = [];
      _step = 0;
      _cells = List.of(widget.face.cells);
    }
  }

  void _settle(StrikeStep step) {
    final width = widget.face.width;
    if (step.kegAt case final keg?) {
      _cells[keg] = kegCell;
    }
    for (final fall in step.falls) {
      _cells[fall.toY * width + fall.x] = fall.rock;
    }
  }

  bool get _playing => _steps.isNotEmpty;

  void _strike(int cell) {
    if (_playing) {
      _ticker.stop();
      reset();
    }
    _focus.requestFocus();
    _cursor = cell;
    widget.onStrike(cell);
  }

  KeyEventResult _onKey(FocusNode node, KeyEvent event) {
    if (event is KeyUpEvent) {
      return KeyEventResult.ignored;
    }
    final width = widget.face.width;
    final x = _cursor % width;
    final y = _cursor ~/ width;
    final next = switch (event.logicalKey) {
      LogicalKeyboardKey.arrowLeft => (math.max(0, x - 1), y),
      LogicalKeyboardKey.arrowRight => (math.min(width - 1, x + 1), y),
      LogicalKeyboardKey.arrowUp => (x, math.max(0, y - 1)),
      LogicalKeyboardKey.arrowDown => (
        x,
        math.min(widget.face.height - 1, y + 1),
      ),
      _ => null,
    };
    if (next != null) {
      setState(() => _cursor = next.$2 * width + next.$1);
      return KeyEventResult.handled;
    }
    if (event is KeyDownEvent &&
        (event.logicalKey == LogicalKeyboardKey.enter ||
            event.logicalKey == LogicalKeyboardKey.space)) {
      _strike(_cursor);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  String _label(int cell) {
    final width = widget.face.width;
    final rock = widget.face.cells[cell];
    return widget.t('quarry.cell', {
      'rock': widget.t(rock == kegCell ? 'quarry.keg' : 'item.$rock'),
      'n': widget.group(cell).length,
      'row': cell ~/ width + 1,
      'column': cell % width + 1,
    });
  }

  @override
  Widget build(BuildContext context) {
    final width = widget.face.width;
    final height = widget.face.height;
    final target = _playing ? null : _hover ?? (_focused ? _cursor : null);
    return AspectRatio(
      aspectRatio: width / height,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final cell = constraints.maxWidth / width;
          int at(Offset point) =>
              (point.dy ~/ cell).clamp(0, height - 1) * width +
              (point.dx ~/ cell).clamp(0, width - 1);
          return Focus(
            focusNode: _focus,
            autofocus: true,
            onKeyEvent: _onKey,
            onFocusChange: (focused) => setState(
              () => _focused =
                  focused &&
                  FocusManager.instance.highlightMode ==
                      FocusHighlightMode.traditional,
            ),
            child: MouseRegion(
              cursor: SystemMouseCursors.click,
              onHover: (event) {
                final over = at(event.localPosition);
                if (over != _hover) {
                  setState(() => _hover = over);
                }
              },
              onExit: (_) => setState(() => _hover = null),
              child: GestureDetector(
                excludeFromSemantics: true,
                onTapDown: (details) => _strike(at(details.localPosition)),
                child: CustomPaint(
                  painter: _FacePainter(
                    width: width,
                    height: height,
                    cells: _cells,
                    step: _playing ? _steps[_step] : null,
                    broken: (_stepTime / _breakTime).clamp(0, 1).toDouble(),
                    fallen: ((_stepTime - _breakTime) / _fallTime)
                        .clamp(0, 1)
                        .toDouble(),
                    chips: _chips,
                    group: target == null ? const {} : widget.group(target),
                    marks: widget.marks,
                    slideText: _playing && _step > 0
                        ? widget.t('quarry.slide', {
                            'n': _step + 1,
                            'rocks': _broken,
                          })
                        : '',
                    frame: _frame,
                  ),
                  child: _cellsForReaders(cell),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  /// One node per cell for screen readers, over the picture.
  Widget _cellsForReaders(double size) => Stack(
    children: [
      for (var i = 0; i < widget.face.cells.length; i++)
        Positioned(
          left: i % widget.face.width * size,
          top: i ~/ widget.face.width * size,
          width: size,
          height: size,
          child: Semantics(
            button: true,
            label: _label(i),
            onTap: () => _strike(i),
            child: const SizedBox.expand(),
          ),
        ),
    ],
  );
}

/// A splinter in flight, in cells.
class _Chip {
  _Chip(this.at, this.speed, this.color);

  Offset at;
  Offset speed;
  final Color color;
  double age = 0;

  void move(double dt) {
    age += dt;
    speed += Offset(0, 16 * dt);
    at += speed * dt;
  }
}

class _FacePainter extends CustomPainter {
  _FacePainter({
    required this.width,
    required this.height,
    required this.cells,
    required this.step,
    required this.broken,
    required this.fallen,
    required this.chips,
    required this.group,
    required this.marks,
    required this.slideText,
    required this.frame,
  });

  final int width;
  final int height;
  final List<String> cells;
  final StrikeStep? step;

  /// Progress of the breaking and of the falling, 0 to 1.
  final double broken;
  final double fallen;
  final List<_Chip> chips;
  final Set<int> group;
  final bool marks;
  final String slideText;
  final int frame;

  static const Map<String, String> _signs = {
    'rubble': 'O',
    'gravel': '∴',
    'clay': '≈',
    'flint': '▲',
    'limestone': '□',
    'ironOre': '+',
    'copperOre': '◆',
    'agate': '◎',
    'amethyst': '★',
    'keg': '!',
  };

  final Paint _rock = Paint()..filterQuality = FilterQuality.medium;

  @override
  void paint(Canvas canvas, Size size) {
    final side = size.width / width;
    final frame = RRect.fromRectAndRadius(
      (Offset.zero & size).inflate(5),
      const Radius.circular(14),
    );
    canvas
      ..drawRRect(
        frame.inflate(5).shift(const Offset(0, 4)),
        Paint()
          ..color = const Color(0x8010161A)
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 9),
      )
      ..drawRRect(frame.inflate(5), Paint()..color = const Color(0xFF8A5D3C))
      ..drawRRect(frame.inflate(1.5), Paint()..color = const Color(0xFF5C3C27))
      ..drawRRect(frame, groundPaint(Ground.slate))
      ..save()
      ..clipRRect(frame);
    final shade = Paint()..color = const Color(0x17203040);
    for (var i = 0; i < cells.length; i++) {
      if ((i % width + i ~/ width).isEven) {
        canvas.drawRect(
          Rect.fromLTWH(i % width * side, i ~/ width * side, side, side),
          shade,
        );
      }
    }
    final step = this.step;
    if (step == null) {
      for (var i = 0; i < cells.length; i++) {
        _paintRock(canvas, side, i % width + 0.0, i ~/ width + 0.0, cells[i]);
      }
    } else {
      _paintStep(canvas, side, step);
    }
    if (group.length > 1) {
      _paintGroup(canvas, side);
    } else if (group.isNotEmpty) {
      _outline(canvas, side, group);
    }
    for (final chip in chips) {
      canvas.drawCircle(
        chip.at * side,
        side * 0.07 * (1 - chip.age),
        Paint()..color = chip.color.withValues(alpha: 1 - chip.age / 0.7),
      );
    }
    canvas.restore();
    if (slideText.isNotEmpty) {
      _paintSlide(canvas, size);
    }
  }

  void _paintStep(Canvas canvas, double side, StrikeStep step) {
    final moving = {
      for (final fall in step.falls)
        if (fall.fromY >= 0) fall.fromY * width + fall.x,
    };
    for (var i = 0; i < cells.length; i++) {
      if (step.broken.containsKey(i) || moving.contains(i)) {
        continue;
      }
      _paintRock(canvas, side, i % width + 0.0, i ~/ width + 0.0, cells[i]);
    }
    final ease = fallen * fallen;
    for (final fall in step.falls) {
      final y = fall.fromY + (fall.toY - fall.fromY) * ease;
      _paintRock(canvas, side, fall.x + 0.0, y, fall.rock);
    }
    if (broken < 1) {
      for (final cell in step.broken.entries) {
        _paintRock(
          canvas,
          side,
          cell.key % width + 0.0,
          cell.key ~/ width + 0.0,
          cell.value,
          scale: 1 + broken * 0.22,
          alpha: 1 - broken,
        );
      }
    }
  }

  void _paintRock(
    Canvas canvas,
    double side,
    double x,
    double y,
    String rock, {
    double scale = 1,
    double alpha = 1,
  }) {
    final frame = Art.shared.ui['rock_$rock'];
    if (frame == null || y <= -1) {
      return;
    }
    final center = Offset((x + 0.5) * side, (y + 0.5) * side);
    _rock.color = Color.fromRGBO(255, 255, 255, alpha);
    frame.drawIn(
      canvas,
      Rect.fromCenter(
        center: center,
        width: side * scale,
        height: side * scale,
      ),
      _rock,
    );
    if (marks) {
      final sign = TextPainter(
        text: TextSpan(
          text: _signs[rock],
          style: TextStyle(
            fontSize: side * 0.3,
            fontWeight: FontWeight.w700,
            color: Tones.ink.withValues(alpha: alpha),
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      canvas.drawCircle(
        center,
        side * 0.2,
        Paint()..color = Tones.glaze.withValues(alpha: 0.92 * alpha),
      );
      sign.paint(canvas, center - Offset(sign.width / 2, sign.height / 2));
    }
  }

  void _paintGroup(Canvas canvas, double side) {
    final light = Paint()..color = const Color(0x33FFFFFF);
    for (final cell in group) {
      canvas.drawRect(
        Rect.fromLTWH(cell % width * side, cell ~/ width * side, side, side),
        light,
      );
    }
    _outline(canvas, side, group);
  }

  /// A line around the cells that would break together.
  void _outline(Canvas canvas, double side, Set<int> cells) {
    final path = Path();
    for (final cell in cells) {
      final x = cell % width;
      final y = cell ~/ width;
      final box = Rect.fromLTWH(x * side, y * side, side, side);
      void edge(bool open, Offset a, Offset b) {
        if (open) {
          path
            ..moveTo(a.dx, a.dy)
            ..lineTo(b.dx, b.dy);
        }
      }

      edge(!cells.contains(cell - width), box.topLeft, box.topRight);
      edge(!cells.contains(cell + width), box.bottomLeft, box.bottomRight);
      edge(x == 0 || !cells.contains(cell - 1), box.topLeft, box.bottomLeft);
      edge(
        x == width - 1 || !cells.contains(cell + 1),
        box.topRight,
        box.bottomRight,
      );
    }
    canvas
      ..drawPath(
        path,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round
          ..strokeWidth = side * 0.1
          ..color = Tones.deep,
      )
      ..drawPath(
        path,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round
          ..strokeWidth = side * 0.055
          ..color = Tones.wheat,
      );
  }

  void _paintSlide(Canvas canvas, Size size) {
    final text = TextPainter(
      text: TextSpan(
        text: slideText,
        style: Lettering.title.copyWith(fontSize: size.width * 0.066),
      ),
      textAlign: TextAlign.center,
      textDirection: TextDirection.ltr,
    )..layout(maxWidth: size.width * 0.9);
    final box = Rect.fromCenter(
      center: Offset(size.width / 2, size.height * 0.16),
      width: text.width + 30,
      height: text.height + 14,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(box, const Radius.circular(12)),
      Paint()..color = Tones.leaf,
    );
    text.paint(canvas, box.topLeft + const Offset(15, 7));
  }

  @override
  bool shouldRepaint(_FacePainter old) =>
      old.frame != frame ||
      old.step != step ||
      old.cells != cells ||
      old.group != group ||
      old.marks != marks;
}
