---
name: sound
description: Adds or changes a sound or tune of Kamionka, cut from a real recording by a script. Use for 'add a sound', 'change the music', 'sound effect for'.
---

# Make a sound

- Only real recordings under CC0, CC BY or in the public domain. No computed beeps: they were refused. Do not take from sites that refuse automated visits.
- Add the recording to `tools/sound/sources.json` with its author, licence and page. An author under CC BY is named in `about.sound` in both language files and in the README.
- Add a recipe to `EFFECTS` in `tools/sound/build.mjs`: which second of which recording, how long, pitch, filters, what lies over it, and how loud. Run `npm run sound` in `tools/` (needs ffmpeg) and commit the script with the files in `app/assets/audio/`.
- Effects are short, start at once and stay below -3 dB. What is heard often (strikes, coins, sowing) has two to four takes, listed in `takesOf` in `app/lib/src/audio/sounds.dart`.
- Look at the spectrogram of what was cut: one clear beginning, no second event at the end, no hum.
- Tie it to the game in `_sounds` of `app/lib/src/state/game.dart` (one sound per action, the most important event wins), or call `ref.read(soundsProvider).play('<name>')` for something only the screen knows. Add the name to `app/test/sounds_test.dart`.
- A sound never carries information alone: the same news is on the screen.
