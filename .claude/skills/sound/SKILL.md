---
name: sound
description: Adds or changes a sound or tune of Kamionka, computed by a script. Use for 'add a sound', 'change the music', 'sound effect for'.
---

# Make a sound

- Everything is in `tools/sound/build.mjs`: oscillators, noise and filters written into samples, piped to ffmpeg. No recorded or downloaded sound.
- Add a function to the effects, run `npm run sound` in `tools/` (needs ffmpeg), commit the script with the file in `app/assets/audio/`.
- Effects are short (under a second), start at once, and peak below -3 dB. Music loops without a gap and stays about 18 dB below full scale.
- Tie it to the game in `_sounds` of `app/lib/src/state/game.dart` (one sound per action, the most important event wins), or call `ref.read(soundsProvider).play('<name>')` for something only the screen knows.
- A sound never carries information alone: the same news is on the screen.
