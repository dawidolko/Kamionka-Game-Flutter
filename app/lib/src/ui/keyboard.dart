/* Whether the player moves around with the keyboard. A ring around the thing in focus helps then, and only then:
   a click moves the focus too.
   watchKeyboard: Starts to watch. Call once, after the binding is ready. */
library;

import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';

bool _inUse = false;

bool get keyboardInUse => _inUse;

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
