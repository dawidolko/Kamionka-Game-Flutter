/* What the game needs from the browser: opening links, the language, installing itself and saving a file.
   Outside a browser the calls do nothing. */
library;

export 'browser_stub.dart' if (dart.library.js_interop) 'browser_web.dart';
