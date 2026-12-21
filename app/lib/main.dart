/// Entry point: loads everything the first screen needs and starts the game.
library;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'src/app.dart';
import 'src/boot.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SemanticsBinding.instance.ensureSemantics();
  final overrides = await boot();
  runApp(ProviderScope(overrides: overrides, child: const KamionkaApp()));
}
