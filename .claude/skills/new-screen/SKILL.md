---
name: new-screen
description: Adds a panel or screen to the Kamionka app in the house style, with texts, keyboard and screen reader support and a test. Use for 'add a panel', 'new screen', 'new tab'.
---

# Add a screen or panel

1. A panel is a file in `app/lib/src/ui/panels/` that returns a `ListView(shrinkWrap: true)`. Add it to `PanelKind` in `hands.dart` and to `_panelBody` in `farm_screen.dart`; the frame, closing and Escape come from there.
2. Use the parts of `ui/glaze.dart`: `Shelf`, `ClayButton`, `Amount`, `CostRow`, `ProgressLine`, `RimTabs`. One copper button per view, moss for things ready to be taken.
3. Texts go through `t('...')` with the same key in `pl.json` and `en.json`. Counted things use `t.plural`.
4. Change the farm only through `act((engine, now) => ...)`.
5. A button in a list needs a `semanticLabel` that names its row ("Visit: Hania Wrzos").
6. State must not be told by colour alone.
7. Add the panel to `app/test/play_test.dart`. The test opens it on three screen sizes in both languages and fails on any overflow.
