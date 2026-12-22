/// PL and EN side by side, always in sight: at the gate and over the farm.
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../state/settings.dart';
import '../text/strings.dart';
import 'glaze.dart';
import 'theme.dart';

class LanguageSwitch extends ConsumerWidget {
  const LanguageSwitch({this.axis = Axis.horizontal, super.key});

  /// Each language under its own name, for screen readers and as a tooltip.
  static const Map<String, String> names = {'pl': 'Polski', 'en': 'English'};

  final Axis axis;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final chosen = ref.watch(settingsProvider.select((s) => s.language));
    return Material(
      color: Tones.glaze,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: const BorderSide(color: Tones.cobalt, width: 2),
      ),
      clipBehavior: Clip.antiAlias,
      child: Flex(
        direction: axis,
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final code in Strings.languages)
            _side(ref, code, chosen: code == chosen),
        ],
      ),
    );
  }

  Widget _side(WidgetRef ref, String code, {required bool chosen}) => Tooltip(
    message: names[code],
    excludeFromSemantics: true,
    child: Semantics(
      button: true,
      selected: chosen,
      child: ColoredBox(
        color: chosen ? Tones.cobalt : Tones.glaze,
        child: PressInk(
          onTap: () => ref
              .read(settingsProvider.notifier)
              .change((s) => s.copyWith(language: code)),
          label: names[code],
          radius: 22,
          ring: chosen ? Tones.wheat : Tones.copper,
          child: SizedBox(
            width: 48,
            height: 44,
            child: Center(
              child: Text(
                code.toUpperCase(),
                textScaler: TextScaler.noScaling,
                style: Lettering.figure.copyWith(
                  fontSize: 17,
                  color: chosen ? Tones.glaze : Tones.cobalt,
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
