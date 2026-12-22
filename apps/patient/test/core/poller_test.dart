import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qxl_core/qxl_core.dart';

var _loads = 0;
final _listProvider = FutureProvider<int>((ref) async => ++_loads);

/// A polled list like the collector's Today tab or the patient's bookings.
class _ListScreen extends ConsumerWidget {
  const _ListScreen();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(_listProvider);
    return Scaffold(
      body: Poller(
        interval: const Duration(minutes: 5),
        onTick: () => ref.invalidate(_listProvider),
        child: Column(
          children: [
            Text('loaded ${value.value ?? 0}'),
            TextButton(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => const Scaffold(body: Text('detail'))),
              ),
              child: const Text('open'),
            ),
          ],
        ),
      ),
    );
  }
}

void main() {
  testWidgets('coming back to a polled screen refreshes it without a build-time error', (tester) async {
    _loads = 0;
    await tester.pumpWidget(const ProviderScope(child: MaterialApp(home: _ListScreen())));
    await tester.pumpAndSettle();
    expect(find.text('loaded 1'), findsOneWidget);

    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();
    expect(find.text('detail'), findsOneWidget);

    // Popping the detail screen makes the list visible again, which used to
    // invalidate the provider in the middle of a build (red error screen).
    tester.state<NavigatorState>(find.byType(Navigator)).pop();
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
    expect(find.text('loaded 2'), findsOneWidget);
  });
}
