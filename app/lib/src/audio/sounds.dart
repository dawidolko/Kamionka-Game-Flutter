/// Sound effects and music. Nothing plays before the player starts the game,
/// because browsers allow sound only after a tap.
library;

import 'package:flame_audio/flame_audio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../state/settings.dart';

final soundsProvider = Provider<Sounds>((ref) {
  final sounds = Sounds();
  ref.listen(
    settingsProvider.select((s) => (s.sound, s.music)),
    (_, next) => sounds.setVolumes(next.$1, next.$2),
    fireImmediately: true,
  );
  ref.onDispose(sounds.stop);
  return sounds;
});

class Sounds {
  final Map<String, Future<AudioPool>> _pools = {};
  double _sound = 0;
  double _music = 0;
  bool _started = false;
  String? _tune;

  void setVolumes(double sound, double music) {
    final wasSilent = _music == 0;
    _sound = sound;
    _music = music;
    if (!_started) {
      return;
    }
    if (music == 0) {
      FlameAudio.bgm.stop().ignore();
    } else if (wasSilent) {
      _startTune().ignore();
    } else {
      FlameAudio.bgm.audioPlayer.setVolume(music * 0.6).ignore();
    }
  }

  /// Call from the first tap.
  void start({required bool night}) {
    _started = true;
    playTune(night: night);
  }

  void playTune({required bool night}) {
    final tune = night ? 'music_night.mp3' : 'music_day.mp3';
    if (tune == _tune) {
      return;
    }
    _tune = tune;
    if (_started && _music > 0) {
      _startTune().ignore();
    }
  }

  Future<void> _startTune() async {
    final tune = _tune;
    if (tune != null) {
      await FlameAudio.bgm.play(tune, volume: _music * 0.6);
    }
  }

  /// Plays an effect by the name of its file in `assets/audio/`.
  void play(String name, {double volume = 1}) {
    if (!_started || _sound == 0) {
      return;
    }
    _playNow(name, volume * _sound).ignore();
  }

  Future<void> _playNow(String name, double volume) async {
    final pool = await _pools.putIfAbsent(
      name,
      () => FlameAudio.createPool('$name.mp3', maxPlayers: 3),
    );
    await pool.start(volume: volume);
  }

  void stop() {
    if (_started) {
      FlameAudio.bgm.stop().ignore();
    }
  }
}
