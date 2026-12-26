/* The offer to buy a plot of land. */
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kamionka_rules/kamionka_rules.dart';

import '../../state/game.dart';
import '../../text/strings.dart';
import '../glaze.dart';
import '../hands.dart';
import '../theme.dart';

class LandPanel extends ConsumerWidget {
  const LandPanel({
    required this.view,
    required this.t,
    required this.hands,
    required this.plot,
    super.key,
  });

  final GameView view;
  final Strings t;
  final FarmHands hands;
  final int plot;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final offer = view.engine.nextPlot;
    final mine = view.state.plots.contains(plot);
    final side = view.data.plotSize;
    return ListView(
      shrinkWrap: true,
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
      children: [
        if (offer == null || mine)
          Text(t('land.mine'), style: Lettering.text)
        else ...[
          Text(t('land.text', {'n': side}), style: Lettering.text),
          const SizedBox(height: 14),
          if (view.state.level < offer.level)
            Text(t('need.level', {'n': offer.level}), style: Lettering.heading)
          else ...[
            CostRow(cost: offer.cost, state: view.state, t: t),
            const SizedBox(height: 14),
            ClayButton(
              label: t('land.buy'),
              expand: true,
              onPressed: view.engine.problemWith(offer.cost) == null
                  ? () {
                      final outcome = ref
                          .read(gameProvider.notifier)
                          .act((engine, now) => engine.buyPlot(plot));
                      if (outcome.ok) {
                        hands
                          ..closePanel()
                          ..say(t('land.bought'), sprite: 'ui_build');
                      }
                    }
                  : null,
            ),
          ],
        ],
      ],
    );
  }
}
