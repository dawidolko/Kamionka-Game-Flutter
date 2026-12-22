---
name: balance-check
description: Checks a change of the balance tables of Kamionka with the simulator and reads the result. Use for 'check the balance', 'is this too strong', after any edit in data/balance.
---

# Check the balance

1. Change numbers only in `data/balance/`. No number of the game belongs in Dart code.
2. Run the simulator: `cd packages/kamionka_rules && dart run tool/simulate.dart 14 1` (days, seed). Without an SDK push the branch; the table is in the summary of the CI run, step "Balance".
3. Read the table against the targets in `docs/economy.md`: level, coins in hand, workshops, energy, slides per strike, place in the league.
4. Compare with the run before the change. Change one thing at a time.
5. When coins pile up, look for a missing thing to spend on before cutting the income. When the player waits, look at the slowest material first.
6. Write the numbers before and after into the commit message, and update the targets in `docs/economy.md` only when the plan has changed, not to fit a result.

It plays two farms: a keen player with five visits of ten minutes a day, and a casual one with two visits of five minutes.
