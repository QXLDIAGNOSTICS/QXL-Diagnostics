import 'package:flutter/foundation.dart';
import 'package:qxl_core/qxl_core.dart';

import 'collect.dart';

/// A partner lab found by name in "Add Referral Lab". The code is never sent
/// to the app; staff type it in.
@immutable
class ReferralLabMatch {
  const ReferralLabMatch({required this.id, required this.name, this.locality, this.city});

  factory ReferralLabMatch.fromJson(Json j) => ReferralLabMatch(
    id: j['id'] as String,
    name: strOr(j['name'], ''),
    locality: str(j['locality']),
    city: str(j['city']),
  );

  final String id;
  final String name;
  final String? locality;
  final String? city;

  String get place => [locality, city].whereType<String>().where((s) => s.isNotEmpty).join(', ');
}

@immutable
class ReferralLab {
  const ReferralLab({
    required this.id,
    required this.name,
    required this.address,
    required this.discountPercent,
    required this.isActive,
    this.locality,
    this.city,
  });

  factory ReferralLab.fromJson(Json j) => ReferralLab(
    id: j['id'] as String,
    name: strOr(j['name'], ''),
    address: strOr(j['address'], ''),
    discountPercent: doubleOrNull(j['discount_percent']) ?? 0,
    isActive: boolOr(j['is_active'], true),
    locality: str(j['locality']),
    city: str(j['city']),
  );

  final String id;
  final String name;
  final String address;
  final double discountPercent;
  final bool isActive;
  final String? locality;
  final String? city;

  String get discountLabel =>
      discountPercent == discountPercent.roundToDouble() ? '${discountPercent.round()}%' : '$discountPercent%';
}

/// `GET /referral/me`: whether this account is connected to a partner lab.
@immutable
class ReferralConnection {
  const ReferralConnection({required this.connected, this.lab, this.connectedAt});

  factory ReferralConnection.fromJson(Json j) => ReferralConnection(
    connected: boolOr(j['connected'], false),
    lab: j['lab'] is Map ? ReferralLab.fromJson(asJson(j['lab'])) : null,
    connectedAt: dateTimeOrNull(j['connected_at']),
  );

  static const none = ReferralConnection(connected: false);

  final bool connected;
  final ReferralLab? lab;
  final DateTime? connectedAt;
}

@immutable
class ReferralQuoteLine {
  const ReferralQuoteLine({
    required this.kind,
    required this.id,
    required this.name,
    required this.cataloguePaise,
    required this.labPaise,
  });

  factory ReferralQuoteLine.fromJson(Json j) => ReferralQuoteLine(
    kind: strOr(j['kind'], 'test'),
    id: j['id'] as String,
    name: strOr(j['name'], ''),
    cataloguePaise: intOrNull(j['catalogue_paise']) ?? 0,
    labPaise: intOrNull(j['lab_paise']) ?? 0,
  );

  final String kind;
  final String id;
  final String name;
  final int cataloguePaise;
  final int labPaise;
}

/// Lab-rate prices for the tests picked so far.
@immutable
class ReferralQuote {
  const ReferralQuote({
    required this.items,
    required this.discountPercent,
    required this.cataloguePaise,
    required this.totalPaise,
  });

  factory ReferralQuote.fromJson(Json j) => ReferralQuote(
    items: asJsonList(j['items']).map(ReferralQuoteLine.fromJson).toList(),
    discountPercent: doubleOrNull(j['discount_percent']) ?? 0,
    cataloguePaise: intOrNull(j['catalogue_paise']) ?? 0,
    totalPaise: intOrNull(j['total_paise']) ?? 0,
  );

  final List<ReferralQuoteLine> items;
  final double discountPercent;
  final int cataloguePaise;
  final int totalPaise;

  int? labPaiseFor(String id) {
    for (final i in items) {
      if (i.id == id) return i.labPaise;
    }
    return null;
  }
}

/// One referred patient in the lab's list.
@immutable
class ReferralOrder {
  const ReferralOrder({
    required this.id,
    required this.reference,
    required this.status,
    required this.stage,
    required this.mode,
    required this.patientName,
    required this.slotDate,
    required this.slotLabel,
    required this.tests,
    required this.billedPaise,
    this.patientPhone,
    this.labPatientRef,
    this.reports = 0,
  });

  factory ReferralOrder.fromJson(Json j) => ReferralOrder(
    id: j['id'] as String,
    reference: strOr(j['reference'], ''),
    status: strOr(j['status'], 'confirmed'),
    stage: strOr(j['stage'], 'awaiting_assignment'),
    mode: strOr(j['mode'], 'pickup'),
    patientName: strOr(j['patient_name'], ''),
    patientPhone: str(j['patient_phone']),
    labPatientRef: str(j['lab_patient_ref']),
    slotDate: DateTime.parse(j['slot_date'] as String),
    slotLabel: strOr(j['slot_label'], ''),
    tests: j['tests'] is List ? (j['tests'] as List).map((e) => '$e').toList() : const [],
    billedPaise: intOrNull(j['billed_paise']) ?? 0,
    reports: intOrNull(j['reports']) ?? 0,
  );

  final String id;
  final String reference;
  final String status;
  final String stage;

  /// `pickup` (QXL collects at the lab) or `dropoff` (the lab sends them).
  final String mode;
  final String patientName;
  final String? patientPhone;
  final String? labPatientRef;
  final DateTime slotDate;
  final String slotLabel;
  final List<String> tests;
  final int billedPaise;
  final int reports;

  bool get isPickup => mode == 'pickup';
  bool get isOpen => status != 'cancelled' && stage != 'report_ready';
}

/// `GET /referral/orders/{id}`: a referred order with its tests, tubes,
/// reports and timeline. Built on the same visit view as home collections.
@immutable
class ReferralDetail {
  const ReferralDetail({
    required this.visit,
    required this.mode,
    required this.barcodes,
    this.labName,
    this.labPatientRef,
    this.patientPhone,
    this.patientDob,
    this.patientGender,
  });

  factory ReferralDetail.fromJson(Json j) {
    final referral = j['referral'] is Map ? asJson(j['referral']) : const <String, dynamic>{};
    final patient = asJson(j['patient']);
    return ReferralDetail(
      visit: HomeVisit.fromJson(j),
      mode: strOr(referral['mode'], 'pickup'),
      labName: str(referral['lab_name']),
      labPatientRef: str(referral['lab_patient_ref']),
      patientPhone: str(patient['phone']),
      patientDob: dateTimeOrNull(patient['date_of_birth']),
      patientGender: str(patient['gender']),
      barcodes: asJsonList(j['specimens']).map((s) => str(s['barcode'])).toList(),
    );
  }

  final HomeVisit visit;
  final String mode;
  final String? labName;
  final String? labPatientRef;
  final String? patientPhone;
  final DateTime? patientDob;
  final String? patientGender;

  /// Tube labels, in the same order as `visit.specimens`.
  final List<String?> barcodes;

  bool get isPickup => mode == 'pickup';
}

/// Stage labels for referred orders (the lab's view, not the patient's).
String referralStageLabel(String stage, {required bool pickup}) => switch (stage) {
  'awaiting_dropoff' => 'Waiting for your samples',
  'awaiting_assignment' => pickup ? 'Pickup booked' : 'Waiting for your samples',
  'collector_assigned' || 'collector_confirmed' => 'Collector assigned for pickup',
  'on_the_way' => 'Collector on the way to your lab',
  'arrived' => 'Collector at your lab',
  'collected' => 'Samples picked up',
  'partially_collected' => 'Some samples picked up',
  'unsuccessful' => 'Pickup not completed',
  'in_transit' => 'On the way to QXL',
  'at_lab' => 'At the QXL lab',
  'partial_report' => 'Partial report ready',
  'report_ready' => 'Report ready',
  'cancelled' => 'Cancelled',
  _ => visitStageLabel(stage),
};
