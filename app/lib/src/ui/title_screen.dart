/// The gate of the village: a view of the valley, the name of the farm and the
/// button that starts the game and its sound.
library;

import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../art/atlas.dart';
import '../audio/sounds.dart';
import '../state/game.dart';
import '../state/settings.dart';
import '../text/strings.dart';
import 'glaze.dart';
import 'theme.dart';

class TitleScreen extends ConsumerStatefulWidget {
  const TitleScreen({super.key});

  @override
  ConsumerState<TitleScreen> createState() => _TitleScreenState();
}

class _TitleScreenState extends ConsumerState<TitleScreen> {
  final TextEditingController _name = TextEditingController();
  late final bool _hasSave = ref.read(gameProvider.notifier).hasSave;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  void _start() {
    final hour = DateTime.now().hour;
    ref.read(soundsProvider).start(night: hour >= 20 || hour < 6);
    final game = ref.read(gameProvider.notifier);
    if (_hasSave) {
      game.resume();
    } else {
      final name = _name.text.trim();
      final t = ref.read(stringsProvider);
      game.startNew(name.isEmpty ? t('title.defaultName') : name);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = ref.watch(stringsProvider);
    final language = ref.watch(settingsProvider.select((s) => s.language));
    return Scaffold(
      body: Stack(
        fit: StackFit.expand,
        children: [
          const CustomPaint(painter: _ValleyPainter()),
          SafeArea(
            child: Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(20),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 430),
                  child: _sign(t, language),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _sign(Strings t, String language) => Container(
    decoration: BoxDecoration(
      color: Tones.glaze,
      borderRadius: BorderRadius.circular(20),
      border: Border.all(color: Tones.deep, width: 3),
      boxShadow: const [
        BoxShadow(
          color: Color(0x66101B38),
          blurRadius: 30,
          offset: Offset(0, 14),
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
            padding: const EdgeInsets.fromLTRB(20, 22, 20, 14),
            child: Column(
              children: [
                Semantics(
                  header: true,
                  child: Text(
                    t('app.title'),
                    textAlign: TextAlign.center,
                    style: Lettering.title.copyWith(fontSize: 54, height: 1),
                  ),
                ),
                const SizedBox(height: 14),
                const SizedBox(
                  height: 18,
                  width: double.infinity,
                  child: CustomPaint(painter: StampPainter()),
                ),
              ],
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(24, 18, 24, 22),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                t(_hasSave ? 'title.back' : 'title.lead'),
                textAlign: TextAlign.center,
                style: Lettering.text.copyWith(fontSize: 19),
              ),
              const SizedBox(height: 16),
              if (!_hasSave) ...[
                TextField(
                  controller: _name,
                  maxLength: 24,
                  style: Lettering.text.copyWith(fontSize: 19),
                  decoration: InputDecoration(
                    labelText: t('title.name'),
                    hintText: t('title.defaultName'),
                    labelStyle: Lettering.text.copyWith(color: Tones.quiet),
                  ),
                  onSubmitted: (_) => _start(),
                ),
                const SizedBox(height: 8),
              ],
              ClayButton(
                label: t(_hasSave ? 'title.continue' : 'title.start'),
                sprite: 'ui_quarry',
                expand: true,
                onPressed: _start,
              ),
              const SizedBox(height: 14),
              Wrap(
                alignment: WrapAlignment.center,
                children: [
                  for (final (code, label) in const [
                    ('pl', 'Polski'),
                    ('en', 'English'),
                  ])
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 5),
                      child: Semantics(
                        selected: language == code,
                        child: TextButton(
                          style: TextButton.styleFrom(
                            minimumSize: const Size(88, 44),
                            foregroundColor: Tones.cobalt,
                            textStyle: Lettering.text.copyWith(
                              fontWeight: language == code
                                  ? FontWeight.w700
                                  : FontWeight.w400,
                              decoration: language == code
                                  ? TextDecoration.underline
                                  : null,
                            ),
                          ),
                          onPressed: () => ref
                              .read(settingsProvider.notifier)
                              .change((s) => s.copyWith(language: code)),
                          child: Text(label),
                        ),
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

/// The valley behind the gate, put together from the sprites.
class _ValleyPainter extends CustomPainter {
  const _ValleyPainter();

  static const List<(String, double, double)> _things = [
    ('n_pine', -520, 60),
    ('n_oak', -430, 20),
    ('n_birch', 470, 30),
    ('n_pine', 560, 70),
    ('b_mill', -330, 90),
    ('b_house2', 330, 110),
    ('n_oak', -600, 170),
    ('b_kiln', -520, 220),
    ('f_soil', 520, 210),
    ('c_sunflower_ripe', 520, 210),
    ('f_soil', 424, 258),
    ('c_wheat_ripe', 424, 258),
    ('f_soil', 616, 258),
    ('c_lavender_ripe', 616, 258),
    ('b_apple', -390, 270),
    ('b_coop', -300, 320),
    ('f_soil', 520, 306),
    ('c_pumpkin_ripe', 520, 306),
    ('b_linden', 260, 330),
    ('b_scarecrow', 380, 350),
    ('b_barn1', -540, 380),
    ('b_fountain', 300, 430),
    ('n_bush', -180, 470),
    ('b_hay', -340, 480),
    ('n_oak', 560, 470),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(
      Offset.zero & size,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFF8DBAC9), Color(0xFFDCE6C4), Color(0xFFA9BD62)],
          stops: [0, 0.32, 0.46],
        ).createShader(Offset.zero & size),
    );
    final scale = math.max(size.width / 1300, size.height / 980);
    canvas
      ..translate(size.width / 2, size.height * 0.36)
      ..scale(scale);
    final paint = Paint()..filterQuality = FilterQuality.medium;
    final hills = Paint()..color = const Color(0xFF93AE5A);
    canvas
      ..drawOval(const Rect.fromLTWH(-1100, -40, 1300, 420), hills)
      ..drawOval(
        const Rect.fromLTWH(-200, -20, 1400, 420),
        hills..color = const Color(0xFFA3BA60),
      )
      ..drawRect(
        const Rect.fromLTWH(-3000, 140, 6000, 3000),
        Paint()..color = const Color(0xFFA9BD62),
      );
    Art.shared.quarries.last.draw(canvas, const Offset(0, -110), paint);
    for (final (name, x, y) in _things) {
      Art.shared.world[name]!.draw(canvas, Offset(x, y), paint);
    }
  }

  @override
  bool shouldRepaint(_ValleyPainter old) => false;
}
