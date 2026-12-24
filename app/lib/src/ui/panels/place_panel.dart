/// One building or field: what it does now, its work, its next level.
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../../art/atlas.dart';
import '../../state/game.dart';
import '../../text/strings.dart';
import '../../world/farm_map.dart';
import '../glaze.dart';
import '../hands.dart';
import '../theme.dart';

/// The picture of a building or of what grows on a field.
String placeSprite(Placed entry) {
  if (entry.def == 'field') {
    return entry.crop == null ? 'f_soil' : 'item_${entry.crop}';
  }
  return entry.def == 'quarry' ? 'ui_quarry' : FarmMap.spriteOf(entry);
}

/// True when something waits to be taken.
bool isReady(Placed entry, GameView view) =>
    (entry.crop != null && entry.readyAt <= view.now) ||
    view.engine.finishedJobs(entry, view.now) > 0;

/// What goes on there, in one line.
String placeStatus(Placed entry, GameView view, Strings t) {
  final def = view.data.building(entry.def);
  if (entry.isBuilding) {
    return t('place.building', {'time': t.time(entry.buildEnd - view.now)});
  }
  if (entry.crop case final crop?) {
    final name = t('item.$crop');
    return entry.readyAt <= view.now
        ? t('field.ready', {'name': name})
        : t('field.grows', {
            'name': name,
            'time': t.time(entry.readyAt - view.now),
          });
  }
  if (def.isField) {
    return t('field.empty');
  }
  final done = view.engine.finishedJobs(entry, view.now);
  if (done > 0) {
    return t('work.done', {'n': done});
  }
  if (entry.jobs.isNotEmpty) {
    return t('work.busy', {'time': t.time(entry.jobs.first.end - view.now)});
  }
  return def.maxLevel > 1 ? t('place.level', {'n': entry.level}) : '';
}

class PlacePanel extends ConsumerWidget {
  const PlacePanel({
    required this.view,
    required this.t,
    required this.hands,
    required this.entry,
    super.key,
  });

  final GameView view;
  final Strings t;
  final FarmHands hands;
  final Placed entry;

  BuildingDef get def => view.data.building(entry.def);
  GameEngine get engine => view.engine;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final act = ref.read(gameProvider.notifier).act;
    return ListView(
      shrinkWrap: true,
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
      children: [
        Text(t('building.${entry.def}.text'), style: Lettering.text),
        const SizedBox(height: 12),
        if (entry.isBuilding) _site(act),
        if (def.isField && !entry.isBuilding) ..._field(act),
        if (def.isWorkshop && entry.level > 0) ..._work(act),
        if (!entry.isBuilding && def.maxLevel > 1) _nextLevel(act),
        const SizedBox(height: 4),
        Wrap(
          spacing: 10,
          runSpacing: 6,
          children: [
            if (entry.def == 'quarry')
              ClayButton(
                label: t('quarry.enter'),
                sprite: 'ui_quarry',
                onPressed: hands.openQuarry,
              )
            else
              ClayButton(
                label: t('place.move'),
                icon: Icons.open_with_rounded,
                tone: ButtonTone.plain,
                onPressed: () => hands.startMoving(entry),
              ),
            if (entry.def == 'barn')
              ClayButton(
                label: t('store.open'),
                tone: ButtonTone.plain,
                onPressed: () => hands.openPanel(PanelKind.store),
              ),
            if ((def.isDecor || def.isField) && entry.crop == null)
              ClayButton(
                label: t('place.remove', {'coins': def.cost.coins ~/ 2}),
                icon: Icons.delete_outline_rounded,
                tone: ButtonTone.plain,
                onPressed: () {
                  if (act((engine, now) => engine.remove(entry.id)).ok) {
                    hands.closePanel();
                  }
                },
              ),
          ],
        ),
      ],
    );
  }

  Widget _site(Act act) {
    final whole = entry.buildEnd - entry.buildStart;
    return Shelf(
      highlight: true,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(placeStatus(entry, view, t), style: Lettering.heading),
          const SizedBox(height: 8),
          ProgressLine(
            share: (view.now - entry.buildStart) / whole,
            label: t('build.time'),
          ),
          const SizedBox(height: 10),
          Text(t('place.lendText'), style: Lettering.small),
          const SizedBox(height: 6),
          ClayButton(
            label: t('place.lend'),
            sprite: 'ui_energy',
            onPressed: view.state.energy > 0
                ? () => act((engine, now) {
                    return engine.helpConstruction(entry.id, now);
                  })
                : null,
          ),
        ],
      ),
    );
  }

  List<Widget> _field(Act act) {
    final crop = entry.crop;
    if (crop != null) {
      final ready = entry.readyAt <= view.now;
      return [
        Shelf(
          highlight: ready,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(placeStatus(entry, view, t), style: Lettering.heading),
              const SizedBox(height: 8),
              ProgressLine(
                share:
                    (view.now - entry.plantedAt) /
                    (entry.readyAt - entry.plantedAt),
                label: t('field.growth'),
                color: Tones.leaf,
              ),
              const SizedBox(height: 10),
              if (ready)
                ClayButton(
                  label: t('field.harvest'),
                  sprite: 'ui_harvest',
                  tone: ButtonTone.leaf,
                  onPressed: () {
                    act((engine, now) => engine.harvest(entry.id, now));
                  },
                )
              else if (!entry.watered)
                ClayButton(
                  label: t('field.water'),
                  sprite: 'ui_water',
                  onPressed: () {
                    act((engine, now) => engine.water(entry.id, now));
                  },
                )
              else
                Text(t('field.watered'), style: Lettering.text),
            ],
          ),
        ),
      ];
    }
    return [
      Text(t('field.choose'), style: Lettering.heading),
      const SizedBox(height: 8),
      for (final seed in view.data.crops.values) _seed(seed),
    ];
  }

  Widget _seed(CropDef seed) {
    final locked = seed.level > view.state.level;
    final name = t('item.${seed.id}');
    final growth = engine.growthMs(seed, view.now);
    return Shelf(
      child: Row(
        children: [
          SpriteView('item_${seed.id}', size: 48, dimmed: locked),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name, style: Lettering.heading.copyWith(fontSize: 18)),
                if (locked)
                  Text(
                    t('need.level', {'n': seed.level}),
                    style: Lettering.small,
                  )
                else
                  Wrap(
                    spacing: 12,
                    children: [
                      Amount(
                        sprite: 'ui_coin',
                        label: t('field.price'),
                        text: '${seed.cost}',
                        missing: view.state.coins < seed.cost,
                        size: 22,
                      ),
                      Amount(
                        sprite: 'ui_time',
                        label: t('field.growth'),
                        text: t.time(growth),
                        size: 22,
                      ),
                      Amount(
                        sprite: 'ui_harvest',
                        label: t('field.yield'),
                        text: '×${seed.yieldCount}',
                        size: 22,
                      ),
                    ],
                  ),
              ],
            ),
          ),
          ClayButton(
            label: t('field.sow'),
            semanticLabel: '${t('field.sow')}: $name',
            tone: ButtonTone.leaf,
            onPressed: locked || view.state.coins < seed.cost
                ? null
                : () => hands.sow(seed.id, id: entry.id),
          ),
        ],
      ),
    );
  }

  List<Widget> _work(Act act) {
    final queue = engine.queueSize(entry);
    final done = engine.finishedJobs(entry, view.now);
    return [
      Row(
        children: [
          Expanded(
            child: Text(
              t('work.queue', {'n': entry.jobs.length, 'of': queue}),
              style: Lettering.heading,
            ),
          ),
          if (done > 0)
            ClayButton(
              label: t('work.collect'),
              tone: ButtonTone.leaf,
              onPressed: () {
                act((engine, now) => engine.collect(entry.id, now));
              },
            ),
        ],
      ),
      const SizedBox(height: 6),
      for (final job in entry.jobs) _job(job),
      const SizedBox(height: 4),
      for (final recipe in def.recipes) _recipe(recipe, act),
    ];
  }

  Widget _job(Job job) {
    final recipe = view.data.recipe(entry.def, job.recipe);
    final output = recipe.outputs.keys.first;
    final ready = job.end <= view.now;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          SpriteView('item_$output', size: 32),
          const SizedBox(width: 10),
          Expanded(
            child: ProgressLine(
              share: (view.now - job.start) / (job.end - job.start),
              label: t('item.$output'),
              color: ready ? Tones.leaf : Tones.copper,
            ),
          ),
          const SizedBox(width: 10),
          SizedBox(
            width: 84,
            child: Text(
              ready
                  ? t('work.ready')
                  : view.now < job.start
                  ? t('work.waits')
                  : t.time(job.end - view.now),
              style: Lettering.figure.copyWith(fontSize: 16),
            ),
          ),
        ],
      ),
    );
  }

  Widget _recipe(RecipeDef recipe, Act act) {
    final locked = entry.level < recipe.buildingLevel;
    final output = recipe.outputs.keys.first;
    final has = recipe.inputs.entries.every(
      (input) => view.state.count(input.key) >= input.value,
    );
    final full = entry.jobs.length >= engine.queueSize(entry);
    return Shelf(
      child: Row(
        children: [
          SpriteView('item_$output', size: 48, dimmed: locked),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${t('item.$output')} ×${recipe.outputs[output]}',
                  style: Lettering.heading.copyWith(fontSize: 18),
                ),
                const SizedBox(height: 3),
                if (locked)
                  Text(
                    t('need.building', {'n': recipe.buildingLevel}),
                    style: Lettering.small,
                  )
                else
                  Wrap(
                    spacing: 12,
                    runSpacing: 4,
                    children: [
                      for (final input in recipe.inputs.entries)
                        Amount(
                          sprite: 'item_${input.key}',
                          label: t('item.${input.key}'),
                          text: '${view.state.count(input.key)}/${input.value}',
                          missing: view.state.count(input.key) < input.value,
                        ),
                      Amount(
                        sprite: 'ui_time',
                        label: t('build.time'),
                        text: t.time(engine.jobMs(entry, recipe)),
                        size: 22,
                      ),
                    ],
                  ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          ClayButton(
            label: t('work.start'),
            semanticLabel: '${t('work.start')}: ${t('item.$output')}',
            onPressed: locked || full || !has
                ? null
                : () => act((engine, now) {
                    return engine.startJob(entry.id, recipe.id, now);
                  }),
          ),
        ],
      ),
    );
  }

  Widget _nextLevel(Act act) {
    if (entry.level >= def.maxLevel) {
      return Shelf(child: Text(t('place.top'), style: Lettering.text));
    }
    final needed = engine.upgradeLevelNeeded(entry);
    final cost = engine.upgradeCost(entry);
    final locked = view.state.level < needed;
    return Shelf(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            t('place.next', {'from': entry.level, 'to': entry.level + 1}),
            style: Lettering.heading,
          ),
          Text(_gain(), style: Lettering.small),
          const SizedBox(height: 8),
          if (locked)
            Text(
              t('need.level', {'n': needed}),
              style: Lettering.text.copyWith(fontWeight: FontWeight.w700),
            )
          else ...[
            CostRow(cost: cost, state: view.state, t: t),
            const SizedBox(height: 8),
            Wrap(
              spacing: 12,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                ClayButton(
                  label: t('place.upgrade'),
                  onPressed: engine.problemWith(cost) == null
                      ? () =>
                            act((engine, now) => engine.upgrade(entry.id, now))
                      : null,
                ),
                Amount(
                  sprite: 'ui_time',
                  label: t('build.time'),
                  text: t.time(engine.upgradeSeconds(entry) * 1000),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  String _gain() => switch (entry.def) {
    'house' => t('gain.house', {
      'n': view.data.whole('energy', 'perHouseLevel'),
    }),
    'barn' => t('gain.barn', {'n': view.data.whole('storage', 'perBarnLevel')}),
    'quarry' => t('gain.quarry', {
      'n': view.data.board['yieldPercentPerQuarryLevel'] as int,
    }),
    _ => t('gain.workshop', {
      'n': view.data.whole('upgrades', 'speedPercentPerLevel'),
    }),
  };
}
