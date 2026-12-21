/**
 * Starts Flutter. The build fills in the two marks. The old service worker of
 * Flutter is left out, because sw.js takes care of playing without a network.
 */
{{flutter_js}}
{{flutter_build_config}}

_flutter.loader.load();
