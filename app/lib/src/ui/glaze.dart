/// Building blocks of the interface: stamped panels, buttons, tags and prices.
library;

import 'package:material_ui/material_ui.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../art/atlas.dart';
import '../text/strings.dart';
import 'keyboard.dart';
import 'theme.dart';

/// A row of stamps pressed into the glaze, as on the rim of a crock.
class StampPainter extends CustomPainter {
  const StampPainter({this.color = Tones.glaze, this.opacity = 0.85});

  final Color color;
  final double opacity;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = color.withValues(alpha: opacity);
    final line = Paint()
      ..color = color.withValues(alpha: opacity * 0.6)
      ..strokeWidth = 1.2;
    final middle = size.height / 2;
    canvas
      ..drawLine(Offset.zero, Offset(size.width, 0), line)
      ..drawLine(Offset(0, size.height), Offset(size.width, size.height), line);
    const step = 26.0;
    final count = (size.width / step).floor();
    final start = (size.width - (count - 1) * step) / 2;
    for (var i = 0; i < count; i++) {
      final center = Offset(start + i * step, middle);
      if (i.isEven) {
        for (var petal = 0; petal < 6; petal++) {
          canvas.drawCircle(
            center + Offset.fromDirection(petal * 1.0472, 4),
            1.7,
            paint,
          );
        }
      } else {
        canvas
          ..drawCircle(center, 2.4, paint)
          ..drawCircle(center - const Offset(8, 0), 1.1, paint)
          ..drawCircle(center + const Offset(8, 0), 1.1, paint);
      }
    }
  }

  @override
  bool shouldRepaint(StampPainter old) =>
      old.color != color || old.opacity != opacity;
}

/// What a button does to the farm, shown by its colour.
enum ButtonTone {
  /// The main action.
  copper(Tones.copper, Tones.copperDark, Tones.glaze),

  /// Good and harmless.
  moss(Tones.moss, Tones.mossDark, Tones.glaze),
  cobalt(Tones.cobalt, Tones.deep, Tones.glaze),
  plain(Tones.stoneware, Tones.rim, Tones.ink),
  alarm(Tones.alarm, Color(0xFF6B1711), Tones.glaze);

  const ButtonTone(this.face, this.edge, this.text);

  final Color face;
  final Color edge;
  final Color text;
}

/// A pressed-clay button. It sinks when it is held.
class ClayButton extends StatefulWidget {
  const ClayButton({
    required this.label,
    required this.onPressed,
    this.icon,
    this.sprite,
    this.tone = ButtonTone.copper,
    this.expand = false,
    this.semanticLabel,
    super.key,
  });

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final String? sprite;
  final ButtonTone tone;
  final bool expand;
  final String? semanticLabel;

  @override
  State<ClayButton> createState() => _ClayButtonState();
}

class _ClayButtonState extends State<ClayButton> {
  bool _held = false;
  bool _focused = false;

  @override
  Widget build(BuildContext context) {
    final off = widget.onPressed == null;
    final face = off ? const Color(0xFFD0D6D5) : widget.tone.face;
    final edge = off ? const Color(0xFFB4BDBE) : widget.tone.edge;
    final text = off ? const Color(0xFF515B63) : widget.tone.text;
    const radius = BorderRadius.all(Radius.circular(11));
    final sink = _held && !off ? 3.0 : 0.0;
    return Semantics(
      container: true,
      button: true,
      enabled: !off,
      child: Padding(
        padding: EdgeInsets.only(top: sink, bottom: 4 - sink),
        child: DecoratedBox(
          decoration: BoxDecoration(
            borderRadius: radius,
            boxShadow: [BoxShadow(color: edge, offset: Offset(0, 4 - sink))],
          ),
          child: Material(
            color: face,
            shape: RoundedRectangleBorder(
              borderRadius: radius,
              side: BorderSide(
                color: _focused ? Tones.wheat : edge,
                width: _focused ? 3 : 1.5,
              ),
            ),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: widget.onPressed,
              onHighlightChanged: (held) => setState(() => _held = held),
              onFocusChange: (focused) =>
                  setState(() => _focused = focused && keyboardInUse),
              child: Semantics(
                label: widget.semanticLabel,
                excludeSemantics: widget.semanticLabel != null,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(
                    minHeight: 46,
                    minWidth: 48,
                  ),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 7,
                    ),
                    child: Row(
                      mainAxisSize: widget.expand
                          ? MainAxisSize.max
                          : MainAxisSize.min,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        if (widget.sprite case final sprite?) ...[
                          SpriteView(sprite, size: 26),
                          const SizedBox(width: 8),
                        ],
                        if (widget.icon case final icon?)
                          Icon(icon, size: 22, color: text),
                        if (widget.icon != null && widget.label.isNotEmpty)
                          const SizedBox(width: 8),
                        if (widget.label.isNotEmpty)
                          Flexible(
                            child: Text(
                              widget.label,
                              textAlign: TextAlign.center,
                              style: Lettering.figure.copyWith(
                                color: text,
                                fontSize: 17,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Something to press, with a ring that shows where the keyboard is.
///
/// [label] replaces the words inside for screen readers. It sits inside the
/// ink, so that the focus and the name are one node.
class PressInk extends StatefulWidget {
  const PressInk({
    required this.onTap,
    required this.child,
    this.radius = 12,
    this.ring = Tones.copper,
    this.label,
    super.key,
  });

  final VoidCallback? onTap;
  final String? label;
  final double radius;
  final Color ring;
  final Widget child;

  @override
  State<PressInk> createState() => _PressInkState();
}

class _PressInkState extends State<PressInk> {
  bool _focused = false;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: widget.onTap,
    focusColor: Colors.transparent,
    onFocusChange: (focused) =>
        setState(() => _focused = focused && keyboardInUse),
    child: DecoratedBox(
      position: DecorationPosition.foreground,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(widget.radius),
        border: Border.all(
          color: _focused ? widget.ring : Colors.transparent,
          width: 5,
        ),
      ),
      child: Semantics(
        label: widget.label,
        excludeSemantics: widget.label != null,
        child: widget.child,
      ),
    ),
  );
}

/// A round button for closing, zooming and settings.
class RoundButton extends StatelessWidget {
  const RoundButton({
    required this.icon,
    required this.label,
    required this.onPressed,
    this.color = Tones.glaze,
    this.iconColor = Tones.cobalt,
    super.key,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onPressed;
  final Color color;
  final Color iconColor;

  @override
  Widget build(BuildContext context) => Tooltip(
    message: label,
    excludeFromSemantics: true,
    child: Semantics(
      label: label,
      button: true,
      enabled: onPressed != null,
      child: Material(
        color: color,
        shape: const CircleBorder(
          side: BorderSide(color: Tones.cobalt, width: 2),
        ),
        clipBehavior: Clip.antiAlias,
        child: PressInk(
          onTap: onPressed,
          radius: 24,
          child: SizedBox.square(
            dimension: 48,
            child: Icon(icon, color: iconColor, size: 26),
          ),
        ),
      ),
    ),
  );
}

/// A picture with a number, such as `3 / 5` ears of wheat.
class Amount extends StatelessWidget {
  const Amount({
    required this.sprite,
    required this.label,
    required this.text,
    this.missing = false,
    this.size = 26,
    super.key,
  });

  final String sprite;

  /// Name of the thing for screen readers and as a tooltip.
  final String label;
  final String text;

  /// Marked with a colour, a line and a word for screen readers.
  final bool missing;
  final double size;

  @override
  Widget build(BuildContext context) => Tooltip(
    message: label,
    excludeFromSemantics: true,
    child: Semantics(
      container: true,
      label: '$label: $text',
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          SpriteView(sprite, size: size),
          const SizedBox(width: 4),
          Text(
            text,
            style: Lettering.figure.copyWith(
              fontSize: 17,
              color: missing ? Tones.alarm : Tones.ink,
              decoration: missing ? TextDecoration.underline : null,
              decorationColor: Tones.alarm,
              decorationThickness: 2,
            ),
          ),
        ],
      ),
    ),
  );
}

/// What something costs, against what the farm has.
class CostRow extends StatelessWidget {
  const CostRow({
    required this.cost,
    required this.state,
    required this.t,
    super.key,
  });

  final Cost cost;
  final GameState state;
  final Strings t;

  @override
  Widget build(BuildContext context) => Wrap(
    spacing: 14,
    runSpacing: 6,
    children: [
      if (cost.coins > 0)
        Amount(
          sprite: 'ui_coin',
          label: t('hud.coins'),
          text: t.number(cost.coins),
          missing: state.coins < cost.coins,
        ),
      for (final entry in cost.items.entries)
        Amount(
          sprite: 'item_${entry.key}',
          label: t('item.${entry.key}'),
          text: '${state.count(entry.key)}/${entry.value}',
          missing: state.count(entry.key) < entry.value,
        ),
    ],
  );
}

/// A bar that fills up, with its meaning for screen readers.
class ProgressLine extends StatelessWidget {
  const ProgressLine({
    required this.share,
    required this.label,
    this.color = Tones.copper,
    this.height = 12,
    super.key,
  });

  final double share;
  final String label;
  final Color color;
  final double height;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    label: label,
    value: '${(share.clamp(0, 1) * 100).round()}%',
    child: Container(
      height: height,
      decoration: BoxDecoration(
        color: Tones.stoneware,
        borderRadius: BorderRadius.circular(height / 2),
        border: Border.all(color: Tones.quiet, width: 1.5),
      ),
      alignment: Alignment.centerLeft,
      child: FractionallySizedBox(
        widthFactor: share.clamp(0, 1).toDouble(),
        heightFactor: 1,
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: color,
            borderRadius: BorderRadius.circular(height / 2),
          ),
        ),
      ),
    ),
  );
}

/// A shelf in a panel: one thing with its actions.
class Shelf extends StatelessWidget {
  const Shelf({required this.child, this.highlight = false, super.key});

  final Widget child;
  final bool highlight;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    explicitChildNodes: true,
    child: Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
      decoration: BoxDecoration(
        color: highlight ? const Color(0xFFFFF6DC) : Colors.white,
        borderRadius: const BorderRadius.only(
          topLeft: Radius.circular(14),
          topRight: Radius.circular(5),
          bottomLeft: Radius.circular(5),
          bottomRight: Radius.circular(14),
        ),
        border: Border.all(
          color: highlight ? Tones.copper : Tones.rim,
          width: highlight ? 2 : 1.2,
        ),
      ),
      child: child,
    ),
  );
}

/// Tabs of a panel, written on the rim.
class RimTabs extends StatelessWidget {
  const RimTabs({
    required this.labels,
    required this.selected,
    required this.onSelect,
    super.key,
  });

  final List<String> labels;
  final int selected;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        for (final (index, label) in labels.indexed)
          Semantics(
            selected: index == selected,
            button: true,
            child: Material(
              color: index == selected ? Tones.cobalt : Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(22),
                side: const BorderSide(color: Tones.cobalt, width: 1.5),
              ),
              clipBehavior: Clip.antiAlias,
              child: PressInk(
                onTap: () => onSelect(index),
                radius: 22,
                ring: index == selected ? Tones.wheat : Tones.copper,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 44),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 9,
                    ),
                    child: Center(
                      widthFactor: 1,
                      heightFactor: 1,
                      child: Text(
                        label,
                        style: Lettering.figure.copyWith(
                          fontSize: 16,
                          color: index == selected ? Tones.glaze : Tones.cobalt,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    ),
  );
}

/// The frame of every panel: a cobalt rim with stamps, then the glaze.
class CrockPanel extends StatelessWidget {
  const CrockPanel({
    required this.title,
    required this.onClose,
    required this.closeLabel,
    required this.child,
    this.sprite,
    this.fromSide = false,
    super.key,
  });

  final String title;
  final String? sprite;
  final VoidCallback onClose;
  final String closeLabel;
  final Widget child;

  /// True on wide screens, where the panel stands at the side.
  final bool fromSide;

  @override
  Widget build(BuildContext context) {
    final radius = fromSide
        ? const BorderRadius.all(Radius.circular(18))
        : const BorderRadius.vertical(top: Radius.circular(22));
    return Semantics(
      namesRoute: true,
      scopesRoute: true,
      explicitChildNodes: true,
      label: title,
      child: Container(
        decoration: BoxDecoration(
          color: Tones.glaze,
          borderRadius: radius,
          border: Border.all(color: Tones.deep, width: 2.5),
          boxShadow: const [
            BoxShadow(
              color: Color(0x55101B38),
              blurRadius: 22,
              offset: Offset(0, 8),
            ),
          ],
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ColoredBox(
              color: Tones.cobalt,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 8, 8),
                child: Row(
                  children: [
                    if (sprite case final sprite?) ...[
                      SpriteView(sprite, size: 36),
                      const SizedBox(width: 10),
                    ],
                    Expanded(
                      child: Semantics(
                        header: true,
                        child: Text(title, style: Lettering.title),
                      ),
                    ),
                    RoundButton(
                      icon: Icons.close_rounded,
                      label: closeLabel,
                      onPressed: onClose,
                    ),
                  ],
                ),
              ),
            ),
            const ColoredBox(
              color: Tones.cobalt,
              child: SizedBox(
                height: 16,
                child: CustomPaint(painter: StampPainter()),
              ),
            ),
            Flexible(
              child: Material(type: MaterialType.transparency, child: child),
            ),
          ],
        ),
      ),
    );
  }
}
