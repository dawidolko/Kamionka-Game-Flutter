/// Cards in the middle of the screen: a new level, the end of a league week,
/// and who came while the game was closed.
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../art/atlas.dart';
import '../state/game.dart';
import '../text/strings.dart';
import '../web/browser.dart';
import 'glaze.dart';
import 'theme.dart';

/// Darkens the farm and holds the focus on one card.
class CardLayer extends StatelessWidget {
  const CardLayer({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.expand,
    children: [
      const ModalBarrier(color: Color(0x99101B38), dismissible: false),
      SafeArea(
        minimum: const EdgeInsets.all(18),
        child: Center(
          child: FocusScope(
            autofocus: true,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: child,
            ),
          ),
        ),
      ),
    ],
  );
}

class _Card extends StatelessWidget {
  const _Card({
    required this.title,
    required this.action,
    required this.onClose,
    required this.children,
    this.crest,
  });

  final String title;
  final String action;
  final VoidCallback onClose;
  final List<Widget> children;
  final Widget? crest;

  @override
  Widget build(BuildContext context) => Semantics(
    scopesRoute: true,
    namesRoute: true,
    explicitChildNodes: true,
    label: title,
    child: Container(
      decoration: BoxDecoration(
        color: Tones.glaze,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Tones.deep, width: 3),
      ),
      clipBehavior: Clip.antiAlias,
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ColoredBox(
              color: Tones.cobalt,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(18, 16, 18, 10),
                child: Column(
                  children: [
                    if (crest case final crest?) ...[
                      crest,
                      const SizedBox(height: 8),
                    ],
                    Semantics(
                      header: true,
                      child: Text(
                        title,
                        style: Lettering.title.copyWith(fontSize: 28),
                        textAlign: TextAlign.center,
                      ),
                    ),
                    const SizedBox(height: 8),
                    const SizedBox(
                      height: 16,
                      width: double.infinity,
                      child: CustomPaint(painter: StampPainter()),
                    ),
                  ],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  ...children,
                  const SizedBox(height: 14),
                  ClayButton(label: action, expand: true, onPressed: onClose),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

/// A new level and what it opens.
class LevelCard extends ConsumerWidget {
  const LevelCard({required this.level, required this.onClose, super.key});

  final int level;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = ref.watch(stringsProvider);
    final data = ref.watch(gameDataProvider);
    final fresh = [
      for (final crop in data.crops.values)
        if (crop.level == level) ('item_${crop.id}', t('item.${crop.id}')),
      for (final def in data.buildings.values)
        if (def.level == level && !def.isGiven && !def.isField)
          ('b_${def.id}', t('building.${def.id}')),
    ];
    return _Card(
      title: t('level.title', {'n': level}),
      action: t('level.close'),
      onClose: onClose,
      children: [
        Text(
          t('level.gift', {
            'coins': level * data.whole('level', 'coinsPerLevel'),
            'rubble': level * data.whole('level', 'rubblePerLevel'),
            'energy': data.whole('energy', 'levelUpRefill'),
          }),
          style: Lettering.text,
          textAlign: TextAlign.center,
        ),
        if (fresh.isNotEmpty) ...[
          const SizedBox(height: 14),
          Text(
            t('level.new'),
            style: Lettering.heading,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          Wrap(
            alignment: WrapAlignment.center,
            spacing: 14,
            runSpacing: 10,
            children: [
              for (final (sprite, name) in fresh)
                SizedBox(
                  width: 104,
                  child: Column(
                    children: [
                      SpriteView(sprite, size: 64),
                      Text(
                        name,
                        style: Lettering.text.copyWith(fontSize: 16),
                        textAlign: TextAlign.center,
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ],
      ],
    );
  }
}

/// The result of a league week.
class LeagueCard extends ConsumerWidget {
  const LeagueCard({
    required this.rank,
    required this.tier,
    required this.onClose,
    super.key,
  });

  final int rank;
  final String tier;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = ref.watch(stringsProvider);
    return _Card(
      title: t('league.endTitle'),
      action: t('level.close'),
      onClose: onClose,
      crest: const SpriteView('ui_league', size: 72),
      children: [
        Text(
          t('league.endText', {'rank': rank, 'tier': t('league.$tier')}),
          style: Lettering.text,
          textAlign: TextAlign.center,
        ),
      ],
    );
  }
}

/// The game runs in another tab; this one has stopped.
class ElsewhereCard extends ConsumerWidget {
  const ElsewhereCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = ref.watch(stringsProvider);
    return _Card(
      title: t('elsewhere.title'),
      action: t('elsewhere.here'),
      onClose: reload,
      children: [
        Text(
          t('elsewhere.text'),
          style: Lettering.text,
          textAlign: TextAlign.center,
        ),
      ],
    );
  }
}

/// Visitors of the time when the game was closed.
class AwayCard extends ConsumerWidget {
  const AwayCard({required this.events, required this.onClose, super.key});

  final List<GameEvent> events;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = ref.watch(stringsProvider);
    final data = ref.watch(gameDataProvider);
    final visits = [
      for (final event in events)
        if (event.type == GameEventType.bonus) event,
    ];
    final league = events
        .where((event) => event.type == GameEventType.leagueEnded)
        .firstOrNull;
    return _Card(
      title: t('away.title'),
      action: t('away.close'),
      onClose: onClose,
      children: [
        if (visits.isNotEmpty)
          Text(t.plural('away.visits', visits.length), style: Lettering.text),
        const SizedBox(height: 6),
        for (final visit in visits.take(6))
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Row(
              children: [
                SpriteView('face_${visit.from}', size: 44),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    t('news.bonus.${visit.id}', {
                      'name': data.neighbours[visit.from]?.name ?? visit.from,
                    }),
                    style: Lettering.text,
                  ),
                ),
              ],
            ),
          ),
        if (league != null) ...[
          const SizedBox(height: 8),
          Text(
            t('league.endText', {
              'rank': league.amount,
              'tier': t('league.${league.id}'),
            }),
            style: Lettering.text,
          ),
        ],
      ],
    );
  }
}
