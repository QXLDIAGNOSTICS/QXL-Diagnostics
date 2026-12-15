import 'package:dio/dio.dart';
import 'package:qxl_core/qxl_core.dart';

import '../models/collect.dart';
import '../models/referral.dart';

/// Partner (referral) labs: connecting this account to a lab with its code,
/// and the lab's referred orders and reports (`/referral/...`).
class ReferralRepository {
  const ReferralRepository(this._api);
  final ApiClient _api;

  Future<List<ReferralLabMatch>> searchLabs(String query, {CancelToken? cancelToken}) => _api.get(
    '/referral/labs/search',
    query: {'q': query.trim()},
    cancelToken: cancelToken,
    decode: (j) => asJsonList(j).map(ReferralLabMatch.fromJson).toList(),
  );

  Future<ReferralConnection> connection() =>
      _api.get('/referral/me', decode: (j) => ReferralConnection.fromJson(asJson(j)));

  Future<ReferralConnection> connect(String labId, String code) => _api.post(
    '/referral/connect',
    body: {'lab_id': labId, 'code': code.trim().toUpperCase()},
    decode: (j) => ReferralConnection.fromJson(asJson(j)),
  );

  Future<void> disconnect() => _api.delete('/referral/me');

  Future<ReferralQuote> quote(List<({String kind, String id})> items, {CancelToken? cancelToken}) => _api.post(
    '/referral/quote',
    body: {
      'items': [
        for (final i in items) {'kind': i.kind, 'id': i.id},
      ],
    },
    cancelToken: cancelToken,
    decode: (j) => ReferralQuote.fromJson(asJson(j)),
  );

  /// Pickup slots at the lab's address on [day].
  Future<List<VisitSlot>> pickupSlots(DateTime day) => _api.get(
    '/referral/slots',
    query: {'date': isoDate(day)},
    decode: (j) => asJsonList(asJson(j)['slots']).map(VisitSlot.fromJson).toList(),
  );

  Future<ReferralDetail> createOrder({required String idempotencyKey, required Json body}) => _api.post(
    '/referral/orders',
    body: body,
    headers: {'Idempotency-Key': idempotencyKey},
    decode: (j) => ReferralDetail.fromJson(asJson(j)),
  );

  Future<({int count, List<ReferralOrder> items})> orders({String? query, int limit = 30, int offset = 0}) => _api.get(
    '/referral/orders',
    query: {
      if (query != null && query.trim().isNotEmpty) 'q': query.trim(),
      'limit': '$limit',
      'offset': '$offset',
    },
    decode: (j) {
      final json = asJson(j);
      return (
        count: intOrNull(json['count']) ?? 0,
        items: asJsonList(json['items']).map(ReferralOrder.fromJson).toList(),
      );
    },
  );

  Future<ReferralDetail> order(String id) =>
      _api.get('/referral/orders/$id', decode: (j) => ReferralDetail.fromJson(asJson(j)));

  Future<ReferralDetail> cancel(String id, String? reason) => _api.post(
    '/referral/orders/$id/cancel',
    body: {'reason': reason},
    decode: (j) => ReferralDetail.fromJson(asJson(j)),
  );

  Future<List<ReportSummary>> reports() =>
      _api.get('/referral/reports', decode: (j) => asJsonList(j).map(ReportSummary.fromJson).toList());

  /// Short-lived signed link for a released report.
  Future<Uri> reportLink(String id) =>
      _api.post('/referral/reports/$id/access', decode: (j) => Uri.parse(asJson(j)['url'] as String));
}
