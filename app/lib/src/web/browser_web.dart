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

/// True when the browser offers to put the game on the home screen.
bool canInstall() => _canInstall();

void install() => _install();

void saveFile(String name, String text) => _saveFile(name, text);

/// The address of the game with a postcard or a bonus in it.
String linkFor(String code) => _linkFor(code);

/// The code the game was opened with, once; empty when there is none.
String takeCode() => _takeCode();

/// The language in the address, `?lang=en`; empty when there is none.
String askedLanguage() => _askedLanguage();

/// Tells the page, and through it screen readers, which language it speaks.
void showLanguage(String language) => _showLanguage(language);

/// False after the game was opened in another tab.
bool ownsTheSave() => _ownsTheSave();

void reload() => _reload();
