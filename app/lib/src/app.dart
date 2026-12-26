/* The application: theme, text size and the choice between title and farm. */
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'state/game.dart';
import 'state/settings.dart';
import 'text/strings.dart';
import 'ui/farm_screen.dart';
import 'ui/theme.dart';
import 'ui/title_screen.dart';
import 'web/browser.dart';

class KamionkaApp extends ConsumerWidget {
  const KamionkaApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = ref.watch(stringsProvider);
    showLanguage(t.language);
    final scale = ref.watch(settingsProvider.select((s) => s.textScale));
    final playing = ref.watch(gameProvider.select((view) => view != null));
    return MaterialApp(
      title: t('app.title'),
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      builder: (context, child) {
        final media = MediaQuery.of(context);
        return MediaQuery(
          data: media.copyWith(
            textScaler: TextScaler.linear(media.textScaler.scale(1) * scale),
          ),
          child: child!,
        );
      },
      home: playing ? const FarmScreen() : const TitleScreen(),
    );
  }
}
