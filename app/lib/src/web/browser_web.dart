/* Calls into `web/bridge.js`.
   canInstall: True when the browser offers to put the game on the home screen.
   takeCode: The code the game was opened with, once; empty when there is none.
   askedLanguage: The language in the address, `?lang=en`; empty when there is none. */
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

@JS('kamionka.linkFor')
external String _linkFor(String code);

@JS('kamionka.takeCode')
external String _takeCode();

@JS('kamionka.askedLanguage')
external String _askedLanguage();

@JS('kamionka.showLanguage')
external void _showLanguage(String language);

@JS('kamionka.ownsTheSave')
external bool _ownsTheSave();

@JS('kamionka.reload')
external void _reload();

void openLink(String address) => _openLink(address);

bool canInstall() => _canInstall();

void install() => _install();

void saveFile(String name, String text) => _saveFile(name, text);

String linkFor(String code) => _linkFor(code);

String takeCode() => _takeCode();

String askedLanguage() => _askedLanguage();

void showLanguage(String language) => _showLanguage(language);

bool ownsTheSave() => _ownsTheSave();

void reload() => _reload();
