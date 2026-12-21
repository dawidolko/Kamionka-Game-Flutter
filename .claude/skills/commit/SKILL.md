---
name: commit
description: Commits a change to Kamionka the way this repository wants it. Use before any commit.
---

# Commit

1. One subject per commit. Code, texts, art and docs of one change belong together.
2. Look at `git diff --cached`: no local paths, no keys, no e-mail addresses, no left-over notes.
3. Texts: both language files have the key. Numbers: only in `data/balance/`.
4. Message in English, imperative, first line up to 72 characters. The body says why, and for balance changes the numbers before and after.
5. Push to `work` or a branch first when Dart code changed and no SDK is at hand: CI formats, analyses, tests and builds. Its artefact `format-and-lock` holds the patch of the formatter.
6. `main` only moves to a commit that passed. A push to `main` publishes the game.
7. Tick a box in `docs/TODO.md` only when the thing works in the live game.
