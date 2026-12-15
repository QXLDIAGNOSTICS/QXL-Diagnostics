import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../data/models/collect.dart';
import '../../data/models/referral.dart';
import '../../data/providers.dart';
import '../../data/repositories/referral_repository.dart';
import '../auth/auth_controller.dart';

final referralRepositoryProvider = Provider((ref) => ReferralRepository(ref.watch(apiClientProvider)));

/// Whether this account is connected to a partner lab. Signed-out users never are.
final referralConnectionProvider = FutureProvider<ReferralConnection>((ref) {
  if (ref.watch(currentUserIdProvider) == null) return ReferralConnection.none;
  return ref.watch(referralRepositoryProvider).connection();
});

/// The lab's referrals, newest first; [query] filters by patient, phone or ID.
final referralOrdersProvider = FutureProvider.autoDispose.family<({int count, List<ReferralOrder> items}), String>((
  ref,
  query,
) {
  ref.watch(currentUserIdProvider);
  return ref.watch(referralRepositoryProvider).orders(query: query);
});

final referralOrderProvider = FutureProvider.autoDispose.family<ReferralDetail, String>((ref, id) {
  ref.watch(currentUserIdProvider);
  return ref.watch(referralRepositoryProvider).order(id);
});

final referralReportsProvider = FutureProvider.autoDispose<List<ReportSummary>>((ref) {
  ref.watch(currentUserIdProvider);
  return ref.watch(referralRepositoryProvider).reports();
});

/// Everything a referral change can affect.
void refreshReferralData(WidgetRef ref, [String? orderId]) {
  ref.invalidate(referralOrdersProvider);
  ref.invalidate(referralReportsProvider);
  if (orderId != null) ref.invalidate(referralOrderProvider(orderId));
}
