/// Whether the player moves around with the keyboard. A ring around the thing in
/// focus helps then, and only then: a click moves the focus too.
library;

import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';

bool _inUse = false;

/// True after a key was pressed, false after a click or a touch.
bool get keyboardInUse => _inUse;

/// Starts to watch. Call once, after the binding is ready.
void watchKeyboard() {
  HardwareKeyboard.instance.addHandler((_) {
    _inUse = true;
    return false;
  });
  GestureBinding.instance.pointerRouter.addGlobalRoute((event) {
    if (event is PointerDownEvent) {
      _inUse = false;
    }
  });
}
