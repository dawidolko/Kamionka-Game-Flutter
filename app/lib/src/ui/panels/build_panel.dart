/// What can be built, and the list of everything that stands on the farm. The
/// list does the same as the map, for playing without looking for places.
library;

import 'package:material_ui/material_ui.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../../art/atlas.dart';
import '../../state/game.dart';
import '../../text/strings.dart';
import '../glaze.dart';
import '../hands.dart';
import '../theme.dart';
import 'place_panel.dart';

class BuildPanel extends StatefulWidget {
  const BuildPanel({
    required this.view,
    required this.t,
    required this.hands,
    super.key,
  });

  final GameView view;
  final Strings t;
  final FarmHands hands;

  @override
  State<BuildPanel> createState() => _BuildPanelState();
}

class _BuildPanelState extends State<BuildPanel> {
  int _tab = 0;

  Strings get t => widget.t;
  GameView get view => widget.view;

  @override
  Widget build(BuildContext context) => ListView(
    shrinkWrap: true,
    padding: const EdgeInsets.fromLTRB(14, 14, 14, 20),
    children: [
      RimTabs(
        labels: [t('build.work'), t('build.decor'), t('build.farm')],
        selected: _tab,
        onSelect: (tab) => setState(() => _tab = tab),
      ),
      if (_tab == 2) ..._standing() else ..._offers(decor: _tab == 1),
    ],
  );

  List<Widget> _offers({required bool decor}) {
    final offers = [
      for (final def in view.data.buildings.values)
        if (!def.isGiven && def.isDecor == decor) def,
    ]..sort((a, b) => _rank(a).compareTo(_rank(b)));
    return [
      if (decor)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Text(
            t('build.charm', {
              'charm': view.engine.charm,
              'percent': view.engine.charmPercent.round(),
            }),
            style: Lettering.text,
          ),
        ),
      for (final def in offers) _offer(def),
    ];
  }

  /// Things to build now first, then by level; finished ones last.
  int _rank(BuildingDef def) {
    final full = view.engine.ownedOf(def.id) >= view.engine.limitOf(def);
    final locked = def.level > view.state.level;
    return (full && !def.isField
            ? 2000
            : locked
            ? 1000
            : 0) +
        def.level;
  }

  Widget _offer(BuildingDef def) {
    final engine = view.engine;
    final owned = engine.ownedOf(def.id);
    final limit = engine.limitOf(def);
    final locked = view.state.level < def.level;
    final full = owned >= limit;
    return Shelf(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SpriteView(def.isField ? 'c_wheat_ripe' : 'b_${def.id}', size: 84),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(t('building.${def.id}'), style: Lettering.heading),
                Text(t('building.${def.id}.text'), style: Lettering.small),
                const SizedBox(height: 6),
                if (locked)
                  Text(
                    t('need.level', {'n': def.level}),
                    style: Lettering.text.copyWith(fontWeight: FontWeight.w700),
                  )
                else if (full)
                  Text(
                    def.isField
                        ? t('build.fieldLimit', {'n': limit})
                        : t('build.owned'),
                    style: Lettering.text.copyWith(fontWeight: FontWeight.w700),
                  )
                else ...[
                  CostRow(cost: engine.buildCost(def), state: view.state, t: t),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 12,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      ClayButton(
                        label: t('build.take'),
                        semanticLabel:
                            '${t('build.take')}: ${t('building.${def.id}')}',
                        onPressed: engine.buildProblem(def) == null
                            ? () => widget.hands.startBuilding(def)
                            : null,
                      ),
                      if (def.seconds > 0)
                        Amount(
                          sprite: 'ui_time',
                          label: t('build.time'),
                          text: t.time(def.seconds * 1000),
                        ),
                      if (def.charm > 0)
                        Amount(
                          sprite: 'ui_charm',
                          label: t('charm'),
                          text: '+${def.charm}',
                        ),
                      if (def.isField || (def.isDecor && owned > 0))
                        Text('$owned / $limit', style: Lettering.small),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  List<Widget> _standing() {
    final ready = [
      for (final entry in view.state.placed)
        if (isReady(entry, view)) entry,
    ];
    final entries = [
      for (final entry in view.state.placed)
        if (!view.data.building(entry.def).isDecor) entry,
    ];
    return [
      if (ready.isNotEmpty)
        Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: ClayButton(
            label: t('build.gather', {'n': ready.length}),
            tone: ButtonTone.moss,
            expand: true,
            onPressed: widget.hands.harvestAll,
          ),
        ),
      for (final entry in entries)
        Shelf(
          highlight: isReady(entry, view),
          child: Row(
            children: [
              SpriteView(placeSprite(entry), size: 52),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      t('building.${entry.def}'),
                      style: Lettering.heading.copyWith(fontSize: 18),
                    ),
                    Text(placeStatus(entry, view, t), style: Lettering.small),
                  ],
                ),
              ),
              ClayButton(
                label: t('open'),
                semanticLabel: '${t('open')}: ${t('building.${entry.def}')}',
                tone: ButtonTone.plain,
                onPressed: () => widget.hands.openPlace(entry.id),
              ),
            ],
          ),
        ),
    ];
  }
}
