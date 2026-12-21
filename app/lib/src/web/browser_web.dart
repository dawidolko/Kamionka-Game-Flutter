/// Calls into `web/bridge.js`.
library;

import 'dart:js_interop';

@JS('kamionka.openLink')
external void _openLink(String address);

@JS('kamionka.canInstall')
external bool _canInstall();

@JS('kamionka.install')
external void _install();

@JS('kamionka.saveFile')
external void _saveFile(String name, String text);

void openLink(String address) => _openLink(address);

/// True when the browser offers to put the game on the home screen.
bool canInstall() => _canInstall();

void install() => _install();

void saveFile(String name, String text) => _saveFile(name, text);
