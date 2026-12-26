/* The gate of the village: a view of the valley, the name of the farm and the button that starts the game and
   its sound. */
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../audio/sounds.dart';
import '../state/game.dart';
import '../text/strings.dart';
import 'glaze.dart';
import 'language_switch.dart';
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
    final size = MediaQuery.sizeOf(context);
    final wide = size.width > size.height;
    return Scaffold(
      body: Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(
            'assets/art/title-${wide ? 'wide' : 'tall'}.webp',
            fit: BoxFit.cover,
            alignment: wide ? Alignment.center : Alignment.topCenter,
            excludeFromSemantics: true,
            filterQuality: FilterQuality.medium,
          ),
          SafeArea(
            child: Align(
              alignment: size.width >= 1000
                  ? const Alignment(-0.86, 0)
                  : wide
                  ? Alignment.center
                  : Alignment.bottomCenter,
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(20),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 430),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      const LanguageSwitch(),
                      const SizedBox(height: 12),
                      _sign(t),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _sign(Strings t) => Container(
    decoration: BoxDecoration(
      color: Tones.linen,
      borderRadius: BorderRadius.circular(28),
      boxShadow: Tones.lift,
    ),
    clipBehavior: Clip.antiAlias,
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Boards(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 22),
            child: Semantics(
              header: true,
              child: Text(
                t('app.title'),
                textAlign: TextAlign.center,
                style: Lettering.title.copyWith(fontSize: 56, height: 1),
              ),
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
            ],
          ),
        ),
      ],
    ),
  );
}
