/// The quarry: the rock face to strike, its beds, and today's haul.
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../art/atlas.dart';
import '../audio/sounds.dart';
import '../quarry/rock_face.dart';
import '../state/game.dart';
import '../state/settings.dart';
import '../text/strings.dart';
import 'glaze.dart';
import 'hands.dart';
import 'hud.dart';
import 'theme.dart';

class QuarryScreen extends ConsumerStatefulWidget {
  const QuarryScreen({required this.hands, required this.onClose, super.key});

  final FarmHands hands;
  final VoidCallback onClose;

  @override
  ConsumerState<QuarryScreen> createState() => _QuarryScreenState();
}

class _QuarryScreenState extends ConsumerState<QuarryScreen> {
  final GlobalKey<RockFaceState> _face = GlobalKey();

  /// What this visit to the quarry has brought.
  final Map<String, int> _haul = {};

  GameController get _controller => ref.read(gameProvider.notifier);

  void _strike(int cell) {
    final before = List.of(ref.read(gameProvider)!.state.face.cells);
    StrikeResult? result;
    final outcome = _controller.act(
      (engine, now) =>
          engine.strike(cell, now, onResult: (value) => result = value),
    );
    if (!outcome.ok) {
      return;
    }
    setState(() {
      for (final event in outcome.events) {
        if (event.type == GameEventType.items) {
          for (final item in event.items.entries) {
            _haul[item.key] = (_haul[item.key] ?? 0) + item.value;
          }
        }
      }
    });
    _face.currentState?.play(before, result!);
  }

  void _choose(int layer) {
    final outcome = _controller.act((engine, now) => engine.chooseLayer(layer));
    if (outcome.ok) {
      ref.read(soundsProvider).play('crumble');
      _face.currentState?.reset();
    }
  }

  @override
  Widget build(BuildContext context) {
    final view = ref.watch(gameProvider);
    final t = ref.watch(stringsProvider);
    final settings = ref.watch(settingsProvider);
    if (view == null) {
      return const SizedBox.shrink();
    }
    final wide = MediaQuery.sizeOf(context).width >= 860;
    final face = view.state.face;
    final board = RockFace(
      key: _face,
      face: face,
      marks: settings.rockMarks,
      calm: settings.reducedMotion,
      t: t,
      group: (cell) => face.cells[cell] == kegCell
          ? QuarryBoard(view.data, face, Rng(1)).blastAt(cell)
          : QuarryBoard(view.data, face, Rng(1)).groupAt(cell),
      onStrike: _strike,
      onSound: ref.read(soundsProvider).play,
    );
    return Material(
      color: const Color(0xFF3F4757),
      child: CustomPaint(
        painter: const _PitPainter(),
        child: SafeArea(
          minimum: const EdgeInsets.all(10),
          child: Column(
            children: [
              _top(view, t),
              const SizedBox(height: 10),
              Expanded(
                child: wide
                    ? Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          SizedBox(
                            width: 250,
                            child: SingleChildScrollView(
                              child: _beds(view, t, stacked: true),
                            ),
                          ),
                          const SizedBox(width: 18),
                          Expanded(child: Center(child: board)),
                          const SizedBox(width: 18),
                          SizedBox(
                            width: 250,
                            child: SingleChildScrollView(child: _bag(view, t)),
                          ),
                        ],
                      )
                    : Column(
                        children: [
                          _beds(view, t, stacked: false),
                          const SizedBox(height: 8),
                          Expanded(child: Center(child: board)),
                          const SizedBox(height: 8),
                          _bag(view, t),
                        ],
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _top(GameView view, Strings t) => Row(
    children: [
      RoundButton(
        icon: Icons.arrow_back_rounded,
        label: t('quarry.back'),
        onPressed: widget.onClose,
      ),
      const SizedBox(width: 10),
      Expanded(
        child: Semantics(
          header: true,
          child: FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              t('building.quarry'),
              style: Lettering.title.copyWith(fontSize: 26),
            ),
          ),
        ),
      ),
      const SizedBox(width: 10),
      Purse(
        view: view,
        t: t,
        onEnergy: () => widget.hands.openPanel(PanelKind.people),
      ),
    ],
  );

  Widget _beds(GameView view, Strings t, {required bool stacked}) {
    final beds = [
      for (final (index, layer) in view.data.layers.indexed)
        _bed(view, t, index, layer),
    ];
    if (stacked) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            t('quarry.beds'),
            style: Lettering.heading.copyWith(color: Tones.glaze),
          ),
          const SizedBox(height: 8),
          for (final bed in beds)
            Padding(padding: const EdgeInsets.only(bottom: 8), child: bed),
          const SizedBox(height: 4),
          ClayButton(
            label: t('quarry.improve', {'n': view.engine.quarryLevel}),
            tone: ButtonTone.plain,
            onPressed: () =>
                widget.hands.openPlace(view.state.firstOf('quarry')!.id),
          ),
        ],
      );
    }
    return SizedBox(
      height: 58,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: beds.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (_, index) => SizedBox(width: 190, child: beds[index]),
      ),
    );
  }

  Widget _bed(GameView view, Strings t, int index, LayerDef layer) {
    final open = view.engine.layerOpen(index);
    final chosen = view.state.face.layer == index;
    final dug = view.state.stat('rocks');
    final need = open
        ? ''
        : view.engine.quarryLevel < layer.quarryLevel
        ? t('quarry.needLevel', {'n': layer.quarryLevel})
        : t('quarry.needDug', {'n': layer.dug - dug});
    final richest = layer.weights.entries.reduce(
      (a, b) => b.value > a.value ? b : a,
    );
    return Semantics(
      button: true,
      selected: chosen,
      enabled: open,
      child: Material(
        color: chosen
            ? Tones.glaze
            : open
            ? const Color(0xFF5D6678)
            : const Color(0xFF4A5263),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(
            color: chosen ? Tones.wheat : const Color(0xFF7C8698),
            width: chosen ? 3 : 1.5,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: PressInk(
          onTap: open && !chosen ? () => _choose(index) : null,
          ring: Tones.wheat,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
            child: Row(
              children: [
                SpriteView('rock_${richest.key}', size: 36, dimmed: !open),
                const SizedBox(width: 8),
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        t('layer.${layer.id}'),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Lettering.figure.copyWith(
                          fontSize: 16,
                          color: chosen ? Tones.ink : Tones.glaze,
                        ),
                      ),
                      if (!open)
                        Text(
                          need,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Lettering.small.copyWith(
                            fontSize: 14,
                            color: const Color(0xFFDDE2EA),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _bag(GameView view, Strings t) => Container(
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: Tones.glaze,
      borderRadius: BorderRadius.circular(14),
      border: Border.all(color: Tones.deep, width: 2),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (_haul.isEmpty)
          Text(t('quarry.how'), style: Lettering.text.copyWith(fontSize: 16))
        else ...[
          Text(
            t('quarry.haul'),
            style: Lettering.heading.copyWith(fontSize: 18),
          ),
          const SizedBox(height: 6),
          Wrap(
            spacing: 14,
            runSpacing: 6,
            children: [
              for (final id in view.data.rockIds)
                if (_haul.containsKey(id))
                  Amount(
                    sprite: 'item_$id',
                    label: t('item.$id'),
                    text: '+${_haul[id]}',
                  ),
            ],
          ),
        ],
        const SizedBox(height: 8),
        Text(
          t('store.room', {
            'used': view.engine.storageUsed,
            'cap': view.engine.storageCap,
          }),
          style: Lettering.small,
        ),
        if (view.engine.storageUsed >= view.engine.storageCap)
          Text(
            t('quarry.full'),
            style: Lettering.text.copyWith(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: Tones.alarm,
            ),
          ),
        if (view.state.energy == 0) ...[
          const SizedBox(height: 8),
          Text(t('quarry.tired'), style: Lettering.text.copyWith(fontSize: 16)),
          const SizedBox(height: 6),
          ClayButton(
            label: t('dock.people'),
            sprite: 'ui_people',
            onPressed: () => widget.hands.openPanel(PanelKind.people),
          ),
        ],
      ],
    ),
  );
}

/// The pit behind the face: beds of rock in bands.
class _PitPainter extends CustomPainter {
  const _PitPainter();

  static const List<Color> _bands = [
    Color(0xFF6B5A48),
    Color(0xFF5C5751),
    Color(0xFF4E5563),
    Color(0xFF434B5C),
    Color(0xFF394153),
    Color(0xFF30384A),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    final height = size.height / _bands.length;
    for (final (index, color) in _bands.indexed) {
      final top = index * height;
      final path = Path()..moveTo(0, top);
      for (var x = 0.0; x <= size.width + 60; x += 60) {
        final wave = ((x ~/ 60) * 37 + index * 53) % 17 - 8.0;
        path.lineTo(x, index == 0 ? 0 : top + wave);
      }
      path
        ..lineTo(size.width, size.height)
        ..lineTo(0, size.height)
        ..close();
      canvas.drawPath(path, Paint()..color = color);
    }
  }

  @override
  bool shouldRepaint(_PitPainter old) => false;
}
