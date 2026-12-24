/// What stays on the screen above the farm: level, coins, energy, the tasks
/// and the row of main buttons.
library;

import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../art/atlas.dart';
import '../state/game.dart';
import '../text/strings.dart';
import 'glaze.dart';
import 'theme.dart';

/// A light plaque that floats over the map.
class Plaque extends StatelessWidget {
  const Plaque({
    required this.child,
    this.padding,
    this.onTap,
    this.label,
    super.key,
  });

  final Widget child;
  final EdgeInsets? padding;
  final VoidCallback? onTap;

  /// Replaces the words inside for screen readers.
  final String? label;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: const BoxDecoration(
      borderRadius: BorderRadius.all(Radius.circular(18)),
      boxShadow: Tones.lift,
    ),
    child: Material(
      color: Tones.glaze,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.all(Radius.circular(18)),
      ),
      clipBehavior: Clip.antiAlias,
      child: PressInk(
        onTap: onTap,
        label: label,
        radius: 18,
        child: Padding(
          padding:
              padding ??
              const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: child,
        ),
      ),
    ),
  );
}

/// Level in a disc with a ring of experience around it.
class LevelBadge extends StatelessWidget {
  const LevelBadge({required this.view, required this.t, super.key});

  final GameView view;
  final Strings t;

  @override
  Widget build(BuildContext context) {
    final state = view.state;
    final need = view.engine.xpToLeave(state.level);
    return Semantics(
      label: t('hud.level.label', {
        'level': state.level,
        'xp': state.xp,
        'need': need,
      }),
      excludeSemantics: true,
      child: SizedBox.square(
        dimension: 58,
        child: CustomPaint(
          painter: _RingPainter(state.xp / need),
          child: Center(
            child: Text(
              '${state.level}',
              style: Lettering.title.copyWith(fontSize: 25),
            ),
          ),
        ),
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  const _RingPainter(this.share);

  final double share;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = size.width / 2;
    canvas
      ..drawCircle(
        center + const Offset(0, 4),
        radius - 1,
        Paint()
          ..color = const Color(0x4D1D2C22)
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 6),
      )
      ..drawCircle(center, radius, Paint()..color = Tones.glaze)
      ..drawCircle(center, radius - 9, Paint()..color = Tones.cobalt)
      ..drawArc(
        Rect.fromCircle(center: center, radius: radius - 5),
        -math.pi / 2,
        2 * math.pi * share.clamp(0, 1),
        false,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 6
          ..strokeCap = StrokeCap.round
          ..color = Tones.copper,
      );
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.share != share;
}

/// Coins and energy.
class Purse extends StatelessWidget {
  const Purse({
    required this.view,
    required this.t,
    required this.onEnergy,
    super.key,
  });

  final GameView view;
  final Strings t;
  final VoidCallback onEnergy;

  @override
  Widget build(BuildContext context) {
    final state = view.state;
    final engine = view.engine;
    final left = engine.energyPointMs - (view.now - state.energyAt);
    final full = state.energy >= engine.energyCap;
    return Wrap(
      spacing: 8,
      runSpacing: 6,
      alignment: WrapAlignment.end,
      children: [
        Plaque(
          child: Semantics(
            label: '${t('hud.coins')}: ${state.coins}',
            excludeSemantics: true,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const SpriteView('ui_coin', size: 32),
                const SizedBox(width: 6),
                Text(t.number(state.coins), style: Lettering.figure),
              ],
            ),
          ),
        ),
        Semantics(
          container: true,
          button: true,
          child: Plaque(
            onTap: onEnergy,
            label: t('hud.energy.label', {
              'energy': state.energy,
              'cap': engine.energyCap,
            }),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const SpriteView('ui_energy', size: 32),
                const SizedBox(width: 6),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      '${state.energy}/${engine.energyCap}',
                      style: Lettering.figure.copyWith(
                        fontSize: full ? 18 : 16,
                      ),
                    ),
                    if (!full)
                      Text(
                        '+1: ${t.time(left)}',
                        style: Lettering.small.copyWith(
                          fontSize: 13,
                          height: 1.05,
                        ),
                      ),
                  ],
                ),
                if (engine.cheer > 0) ...[
                  const SizedBox(width: 8),
                  const SpriteView('ui_cheer', size: 28),
                  const SizedBox(width: 3),
                  Text(
                    '${engine.cheer}',
                    style: Lettering.figure.copyWith(fontSize: 16),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// The task on top of the list, always in sight.
class TaskTag extends StatelessWidget {
  const TaskTag({
    required this.view,
    required this.t,
    required this.onTap,
    super.key,
  });

  final GameView view;
  final Strings t;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final engine = view.engine;
    final quests = engine.activeQuests;
    if (quests.isEmpty) {
      return const SizedBox.shrink();
    }
    final quest = quests.firstWhere(
      engine.questReady,
      orElse: () => quests.first,
    );
    final ready = engine.questReady(quest);
    final have = math.min(engine.statOf(quest.stat), quest.count);
    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 270),
      child: Semantics(
        button: true,
        child: Plaque(
          onTap: onTap,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              SpriteView(ready ? 'ui_gift' : 'ui_quests', size: 38),
              const SizedBox(width: 8),
              Flexible(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      t('quest.${quest.id}'),
                      style: Lettering.text.copyWith(
                        fontSize: 15.5,
                        height: 1.15,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      ready ? t('quests.ready') : '$have / ${quest.count}',
                      style: Lettering.small.copyWith(
                        fontSize: 14.5,
                        color: ready ? Tones.leaf : Tones.quiet,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// One of the main buttons at the bottom.
class DockItem {
  const DockItem(this.sprite, this.label, this.onTap, {this.badge = 0});

  final String sprite;
  final String label;
  final VoidCallback onTap;

  /// Things waiting there.
  final int badge;
}

/// The shelf with the main buttons.
class Dock extends StatelessWidget {
  const Dock({required this.items, super.key});

  final List<DockItem> items;

  @override
  Widget build(BuildContext context) => Container(
    constraints: const BoxConstraints(maxWidth: 560),
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(24),
      boxShadow: Tones.lift,
    ),
    clipBehavior: Clip.antiAlias,
    child: Boards(
      child: Row(
        children: [for (final item in items) Expanded(child: _button(item))],
      ),
    ),
  );

  Widget _button(DockItem item) => Semantics(
    container: true,
    button: true,
    child: Material(
      color: Colors.transparent,
      child: PressInk(
        onTap: item.onTap,
        label: item.badge > 0 ? '${item.label} (${item.badge})' : item.label,
        ring: Tones.wheat,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(2, 9, 2, 8),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Badge(
                isLabelVisible: item.badge > 0,
                backgroundColor: Tones.wheat,
                textColor: Tones.ink,
                textStyle: Lettering.figure.copyWith(fontSize: 13),
                label: Text('${item.badge}'),
                child: Container(
                  width: 54,
                  height: 54,
                  alignment: Alignment.center,
                  decoration: const BoxDecoration(
                    color: Tones.glaze,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(color: Color(0x66102236), offset: Offset(0, 3)),
                    ],
                  ),
                  child: SpriteView(item.sprite, size: 42),
                ),
              ),
              const SizedBox(height: 5),
              FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(
                  item.label,
                  maxLines: 1,
                  style: Lettering.figure.copyWith(
                    color: Tones.glaze,
                    fontSize: 14.5,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}
