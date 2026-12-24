/// The list of tasks with their rewards.
library;

import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../../art/atlas.dart';
import '../../state/game.dart';
import '../../text/strings.dart';
import '../glaze.dart';
import '../hands.dart';
import '../theme.dart';

class TasksPanel extends ConsumerStatefulWidget {
  const TasksPanel({
    required this.view,
    required this.t,
    required this.hands,
    super.key,
  });

  final GameView view;
  final Strings t;
  final FarmHands hands;

  @override
  ConsumerState<TasksPanel> createState() => _TasksPanelState();
}

class _TasksPanelState extends ConsumerState<TasksPanel> {
  int _tab = 0;

  GameView get view => widget.view;
  Strings get t => widget.t;
  FarmHands get hands => widget.hands;

  @override
  Widget build(BuildContext context) => ListView(
    shrinkWrap: true,
    padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
    children: [
      RimTabs(
        labels: [t('dock.tasks'), t('badges.title'), t('chronicle.title')],
        selected: _tab,
        onSelect: (tab) => setState(() => _tab = tab),
      ),
      ...switch (_tab) {
        0 => _tasks(),
        1 => [
          Text(t('badges.text'), style: Lettering.text),
          const SizedBox(height: 12),
          for (final badge in view.data.badges) _badge(badge),
        ],
        _ => _chronicle(),
      },
    ],
  );

  List<Widget> _tasks() {
    final quests = view.engine.activeQuests;
    return [
      Text(
        t('quests.done', {
          'n': view.state.questsDone.length,
          'of': view.data.quests.length,
        }),
        style: Lettering.text,
      ),
      const SizedBox(height: 12),
      if (quests.isEmpty) Text(t('quests.none'), style: Lettering.text),
      for (final quest in quests) _task(quest),
    ];
  }

  Widget _badge(BadgeDef badge) {
    final engine = view.engine;
    final taken = engine.badgeStep(badge);
    final ready = engine.badgeReady(badge);
    final name = t('badge.${badge.id}');
    final done = taken == badge.steps.length;
    final next = badge.steps[done ? taken - 1 : taken];
    final have = math.min(engine.statOf(badge.stat), next);
    return Shelf(
      highlight: ready,
      child: Row(
        children: [
          SpriteView(badge.sprite, size: 50, dimmed: taken == 0 && !ready),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name, style: Lettering.heading.copyWith(fontSize: 18)),
                Text(t('badge.${badge.id}.text'), style: Lettering.small),
                const SizedBox(height: 6),
                ProgressLine(
                  share: have / next,
                  label: name,
                  color: ready || done ? Tones.leaf : Tones.copper,
                ),
                const SizedBox(height: 4),
                Wrap(
                  spacing: 12,
                  children: [
                    Text(
                      '${t.number(have)} / ${t.number(next)}',
                      style: Lettering.figure.copyWith(fontSize: 15),
                    ),
                    Text(
                      t('badges.step', {'n': taken, 'of': badge.steps.length}),
                      style: Lettering.small,
                    ),
                  ],
                ),
              ],
            ),
          ),
          if (ready) ...[
            const SizedBox(width: 8),
            ClayButton(
              label: t('quests.take'),
              semanticLabel: '${t('quests.take')}: $name',
              tone: ButtonTone.leaf,
              onPressed: () => ref
                  .read(gameProvider.notifier)
                  .act((engine, now) => engine.claimBadge(badge.id)),
            ),
          ],
        ],
      ),
    );
  }

  /// Counters worth reading, with the text key of each.
  static const List<(String, String)> _lines = [
    ('ui_quarry', 'strikes'),
    ('rock_rubble', 'rocks'),
    ('rock_clay', 'slides'),
    ('rock_keg', 'kegs'),
    ('ui_harvest', 'harvest'),
    ('ui_orders', 'order'),
    ('ui_polish', 'help'),
    ('ui_cheer', 'bonus'),
    ('ui_renown', 'renown'),
    ('ui_coin', 'earned'),
  ];

  List<Widget> _chronicle() {
    final days = view.engine.calendar;
    final age = days.dayOf(view.now) - days.dayOf(view.state.createdAt) + 1;
    return [
      Text(
        t('chronicle.text', {'name': view.state.farmName, 'n': age}),
        style: Lettering.text,
      ),
      const SizedBox(height: 10),
      for (final (sprite, stat) in _lines)
        MergeSemantics(
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 5),
            child: Row(
              children: [
                SpriteView(sprite, size: 34),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(t('chronicle.$stat'), style: Lettering.text),
                ),
                Text(t.number(view.state.stat(stat)), style: Lettering.figure),
              ],
            ),
          ),
        ),
    ];
  }

  Widget _task(QuestDef quest) {
    final ready = view.engine.questReady(quest);
    final have = math.min(view.engine.statOf(quest.stat), quest.count);
    final title = t('quest.${quest.id}');
    return Shelf(
      highlight: ready,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(title, style: Lettering.heading),
          Text(t('quest.${quest.id}.text'), style: Lettering.text),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: ProgressLine(
                  share: have / quest.count,
                  label: title,
                  color: ready ? Tones.leaf : Tones.copper,
                ),
              ),
              const SizedBox(width: 10),
              Text(
                '${t.number(have)} / ${t.number(quest.count)}',
                style: Lettering.figure,
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: Wrap(
                  spacing: 12,
                  runSpacing: 4,
                  children: [
                    if (quest.coins > 0)
                      Amount(
                        sprite: 'ui_coin',
                        label: t('hud.coins'),
                        text: '+${quest.coins}',
                      ),
                    Amount(
                      sprite: 'ui_xp',
                      label: t('hud.xp'),
                      text: '+${quest.xp}',
                    ),
                    for (final item in quest.items.entries)
                      Amount(
                        sprite: 'item_${item.key}',
                        label: t('item.${item.key}'),
                        text: '+${item.value}',
                      ),
                  ],
                ),
              ),
              if (ready)
                ClayButton(
                  label: t('quests.take'),
                  semanticLabel: '${t('quests.take')}: $title',
                  tone: ButtonTone.leaf,
                  onPressed: () => ref
                      .read(gameProvider.notifier)
                      .act((engine, now) => engine.claimQuest(quest.id)),
                )
              else
                ClayButton(
                  label: t('quests.show'),
                  semanticLabel: '${t('quests.show')}: $title',
                  tone: ButtonTone.plain,
                  onPressed: () => hands.guide(quest),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
