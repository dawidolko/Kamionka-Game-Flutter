/// Sound effects, music and the sound of the place: hens by day, a fire and
/// crickets by night. Nothing plays before the player starts the game, because
/// browsers allow sound only after a tap, and nothing plays out of sight.
library;

import 'package:flame_audio/flame_audio.dart';
import 'package:flutter/foundation.dart' show visibleForTesting;
import 'package:flutter/widgets.dart' show AppLifecycleListener;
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

/// Effects recorded more than once. The takes follow each other, so that ten
/// strikes in a row are not one strike heard ten times.
const Map<String, int> takesOf = {
  'strike': 4,
  'crumble': 2,
  'coin': 3,
  'hammer': 3,
  'harvest': 3,
  'plant': 2,
  'collect': 2,
  'water': 2,
};

class Sounds {
  final Map<String, Future<AudioPool>> _pools = {};
  final Map<String, int> _heard = {};
  AppLifecycleListener? _watch;
  AudioPlayer? _place;
  int _placeCall = 0;
  bool _night = false;
  double _sound = 0;
  double _music = 0;
  bool _started = false;
  String? _tune;

  void setVolumes(double sound, double music) {
    final wasSilent = _music == 0;
    final wasStill = _sound == 0;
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
    if (sound == 0 || wasStill) {
      _startPlace().ignore();
    } else {
      _place?.setVolume(sound * 0.7).ignore();
    }
  }

  /// Call from the first tap.
  void start({required bool night}) {
    _started = true;
    _watch ??= AppLifecycleListener(onHide: _rest, onShow: _wake);
    playTune(night: night);
  }

  void _rest() {
    FlameAudio.bgm.pause().ignore();
    _place?.pause().ignore();
  }

  void _wake() {
    if (_music > 0) {
      FlameAudio.bgm.resume().ignore();
    }
    if (_sound > 0) {
      _place?.resume().ignore();
    }
  }

  void playTune({required bool night}) {
    final tune = night ? 'music_night.mp3' : 'music_day.mp3';
    if (tune == _tune) {
      return;
    }
    _tune = tune;
    _night = night;
    if (_started && _music > 0) {
      _startTune().ignore();
    }
    if (_started) {
      _startPlace().ignore();
    }
  }

  Future<void> _startTune() async {
    final tune = _tune;
    if (tune != null) {
      await FlameAudio.bgm.play(tune, volume: _music * 0.6);
    }
  }

  /// Ends the sound of the place and, unless sounds are off, begins the one
  /// that fits the hour.
  Future<void> _startPlace() async {
    final call = ++_placeCall;
    final before = _place;
    _place = null;
    await before?.dispose();
    if (_sound == 0 || call != _placeCall) {
      return;
    }
    final now = await FlameAudio.loopLongAudio(
      _night ? 'place_night.mp3' : 'place_day.mp3',
      volume: _sound * 0.7,
    );
    // Another change came while this one was loading.
    if (call != _placeCall) {
      await now.dispose();
      return;
    }
    _place = now;
  }

  /// The file of the next take of [name].
  @visibleForTesting
  String nextTake(String name) {
    final takes = takesOf[name];
    if (takes == null) {
      return '$name.mp3';
    }
    final turn = _heard.update(name, (n) => n + 1, ifAbsent: () => 0);
    return '$name${turn % takes + 1}.mp3';
  }

  /// Plays an effect by its name: a file in `assets/audio/`, or one of its
  /// takes.
  void play(String name, {double volume = 1}) {
    if (!_started || _sound == 0) {
      return;
    }
    _playNow(name, volume * _sound).ignore();
  }

  Future<void> _playNow(String name, double volume) async {
    final file = nextTake(name);
    final pool = await _pools.putIfAbsent(
      file,
      () => FlameAudio.createPool(file, maxPlayers: 3),
    );
    await pool.start(volume: volume);
  }

  void stop() {
    if (_started) {
      FlameAudio.bgm.stop().ignore();
    }
    _watch?.dispose();
    _placeCall++;
    _place?.dispose().ignore();
    _place = null;
  }
}
