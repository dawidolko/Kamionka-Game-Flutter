/// The list of tasks with their rewards.
library;

import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../../state/game.dart';
import '../../text/strings.dart';
import '../glaze.dart';
import '../hands.dart';
import '../theme.dart';

class TasksPanel extends ConsumerWidget {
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
  Widget build(BuildContext context, WidgetRef ref) {
    final quests = view.engine.activeQuests;
    return ListView(
      shrinkWrap: true,
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      children: [
        Text(
          t('quests.done', {
            'n': view.state.questsDone.length,
            'of': view.data.quests.length,
          }),
          style: Lettering.text,
        ),
        const SizedBox(height: 12),
        if (quests.isEmpty) Text(t('quests.none'), style: Lettering.text),
        for (final quest in quests) _task(quest, ref),
      ],
    );
  }

  Widget _task(QuestDef quest, WidgetRef ref) {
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
                  color: ready ? Tones.moss : Tones.copper,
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
                  tone: ButtonTone.moss,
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
