/* Settings, the save in and out, and what stands behind the game. */
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../state/game.dart';
import '../../state/settings.dart';
import '../../text/strings.dart';
import '../../web/browser.dart';
import '../glaze.dart';
import '../hands.dart';
import '../theme.dart';

class SettingsPanel extends ConsumerStatefulWidget {
  const SettingsPanel({
    required this.view,
    required this.t,
    required this.hands,
    super.key,
  });

  final GameView view;
  final Strings t;
  final FarmHands hands;

  @override
  ConsumerState<SettingsPanel> createState() => _SettingsPanelState();
}

class _SettingsPanelState extends ConsumerState<SettingsPanel> {
  static const String _source =
      'https://github.com/dawidolko/Kamionka-Game-Flutter';
  static const List<double> _sizes = [0.9, 1, 1.15, 1.3];

  late final TextEditingController _name = TextEditingController(
    text: widget.view.state.farmName,
  );
  final TextEditingController _save = TextEditingController();
  bool _deleting = false;

  Strings get t => widget.t;

  @override
  void dispose() {
    _name.dispose();
    _save.dispose();
    super.dispose();
  }

  void _change(Settings Function(Settings) edit) =>
      ref.read(settingsProvider.notifier).change(edit);

  @override
  Widget build(BuildContext context) {
    final settings = ref.watch(settingsProvider);
    return ListView(
      shrinkWrap: true,
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 24),
      children: [
        _heading('settings.language'),
        RimTabs(
          labels: const ['Polski', 'English'],
          selected: Strings.languages.indexOf(settings.language),
          onSelect: (index) =>
              _change((s) => s.copyWith(language: Strings.languages[index])),
        ),
        _heading('settings.hearing'),
        _slider(
          'settings.sound',
          settings.sound,
          (value) => _change((s) => s.copyWith(sound: value)),
        ),
        _slider(
          'settings.music',
          settings.music,
          (value) => _change((s) => s.copyWith(music: value)),
        ),
        const SizedBox(height: 8),
        _heading('settings.seeing'),
        Text(t('settings.textSize'), style: Lettering.text),
        const SizedBox(height: 6),
        RimTabs(
          labels: [for (final size in _sizes) '${(size * 100).round()}%'],
          selected: _sizes.indexOf(settings.textScale),
          onSelect: (index) =>
              _change((s) => s.copyWith(textScale: _sizes[index])),
        ),
        _switch(
          'settings.calm',
          settings.reducedMotion,
          (value) => _change((s) => s.copyWith(reducedMotion: value)),
        ),
        _switch(
          'settings.marks',
          settings.rockMarks,
          (value) => _change((s) => s.copyWith(rockMarks: value)),
        ),
        _switch(
          'settings.day',
          settings.alwaysDay,
          (value) => _change((s) => s.copyWith(alwaysDay: value)),
        ),
        _switch(
          'settings.left',
          settings.leftHanded,
          (value) => _change((s) => s.copyWith(leftHanded: value)),
        ),
        const SizedBox(height: 14),
        _heading('settings.farm'),
        TextField(
          controller: _name,
          maxLength: 24,
          style: Lettering.text,
          decoration: InputDecoration(labelText: t('title.name')),
          onSubmitted: (_) => _rename(),
        ),
        ClayButton(
          label: t('settings.rename'),
          tone: ButtonTone.plain,
          onPressed: _rename,
        ),
        const SizedBox(height: 14),
        Text(t('settings.saveText'), style: Lettering.text),
        const SizedBox(height: 8),
        Wrap(
          spacing: 10,
          runSpacing: 6,
          children: [
            ClayButton(
              label: t('settings.saveFile'),
              icon: Icons.download_rounded,
              tone: ButtonTone.cobalt,
              onPressed: () => saveFile(
                'kamionka-${widget.view.state.farmId}.json',
                widget.view.state.encode(),
              ),
            ),
            ClayButton(
              label: t('settings.saveCopy'),
              icon: Icons.copy_rounded,
              tone: ButtonTone.plain,
              onPressed: () async {
                await Clipboard.setData(
                  ClipboardData(text: widget.view.state.encode()),
                );
                widget.hands.say(t('settings.saveCopied'));
              },
            ),
          ],
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _save,
          minLines: 1,
          maxLines: 3,
          style: Lettering.text,
          decoration: InputDecoration(labelText: t('settings.import')),
        ),
        const SizedBox(height: 6),
        Align(
          alignment: Alignment.centerLeft,
          child: ClayButton(
            label: t('settings.importUse'),
            tone: ButtonTone.plain,
            onPressed: _import,
          ),
        ),
        const SizedBox(height: 14),
        if (_deleting) ...[
          Text(t('settings.deleteSure'), style: Lettering.heading),
          const SizedBox(height: 8),
          Wrap(
            spacing: 10,
            children: [
              ClayButton(
                label: t('settings.deleteYes'),
                tone: ButtonTone.alarm,
                onPressed: () => ref.read(gameProvider.notifier).deleteFarm(),
              ),
              ClayButton(
                label: t('settings.deleteNo'),
                tone: ButtonTone.plain,
                onPressed: () => setState(() => _deleting = false),
              ),
            ],
          ),
        ] else
          Align(
            alignment: Alignment.centerLeft,
            child: ClayButton(
              label: t('settings.delete'),
              icon: Icons.delete_outline_rounded,
              tone: ButtonTone.plain,
              onPressed: () => setState(() => _deleting = true),
            ),
          ),
        const SizedBox(height: 20),
        _heading('about.title'),
        Text(t('about.text'), style: Lettering.text),
        const SizedBox(height: 10),
        Text(t('about.sound'), style: Lettering.small),
        const SizedBox(height: 10),
        Wrap(
          spacing: 10,
          runSpacing: 6,
          children: [
            if (canInstall())
              ClayButton(
                label: t('about.install'),
                icon: Icons.install_mobile_rounded,
                tone: ButtonTone.cobalt,
                onPressed: install,
              ),
            ClayButton(
              label: t('about.source'),
              tone: ButtonTone.plain,
              onPressed: () => openLink(_source),
            ),
            ClayButton(
              label: 'GitHub Sponsors',
              tone: ButtonTone.plain,
              onPressed: () =>
                  openLink('https://github.com/sponsors/dawidolko'),
            ),
            ClayButton(
              label: 'buycoffee.to',
              tone: ButtonTone.plain,
              onPressed: () => openLink('https://buycoffee.to/dawidolko'),
            ),
            ClayButton(
              label: t('about.licences'),
              tone: ButtonTone.plain,
              onPressed: () => showLicensePage(
                context: context,
                applicationName: t('app.title'),
              ),
            ),
          ],
        ),
      ],
    );
  }

  void _rename() {
    final outcome = ref
        .read(gameProvider.notifier)
        .act((engine, now) => engine.rename(_name.text));
    if (outcome.ok) {
      widget.hands.say(t('settings.renamed'));
    }
  }

  void _import() {
    final done = ref.read(gameProvider.notifier).importSave(_save.text);
    if (done) {
      _save.clear();
    }
    widget.hands.say(t(done ? 'settings.imported' : 'settings.importBad'));
  }

  Widget _heading(String key) => Padding(
    padding: const EdgeInsets.only(bottom: 8),
    child: Semantics(
      header: true,
      child: Text(t(key), style: Lettering.heading),
    ),
  );

  Widget _slider(String key, double value, ValueChanged<double> onChanged) =>
      Row(
        children: [
          SizedBox(width: 84, child: Text(t(key), style: Lettering.text)),
          Expanded(
            child: Semantics(
              label: t(key),
              child: Slider(
                value: value,
                divisions: 10,
                onChanged: onChanged,
                semanticFormatterCallback: (v) => '${(v * 100).round()}%',
              ),
            ),
          ),
          SizedBox(
            width: 48,
            child: Text(
              '${(value * 100).round()}%',
              textAlign: TextAlign.right,
              style: Lettering.figure.copyWith(fontSize: 16),
            ),
          ),
        ],
      );

  Widget _switch(String key, bool value, ValueChanged<bool> onChanged) =>
      SwitchListTile(
        contentPadding: EdgeInsets.zero,
        title: Text(t(key), style: Lettering.text),
        subtitle: Text(t('$key.text'), style: Lettering.small),
        activeTrackColor: Tones.cobalt,
        value: value,
        onChanged: onChanged,
      );
}
