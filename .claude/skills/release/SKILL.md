---
name: release
description: Publishes a version of Kamionka - changelog, version number, tag, and a check of the live game. Use for 'release', 'publish a version'.
---

# Release

1. CI of `main` is green, and the live page shows the last commit.
2. Play the live game for five minutes on a narrow and a wide screen, starting from an older save as well as from nothing.
3. `CHANGELOG.md`: move "Unreleased" under the new version with the date. Say what a player notices first.
4. Raise `version` in `app/pubspec.yaml`. When the save format changed, `saveVersion` was raised too and `migrateSave` has a step with a test.
5. Take new screenshots of the live game for `docs/readme/` when the look changed. Never a mock-up.
6. Commit, push, wait for CI, then `git tag v<version>` and `gh release create` with the section of the changelog.
