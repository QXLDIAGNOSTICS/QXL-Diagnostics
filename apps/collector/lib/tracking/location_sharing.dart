import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:geolocator/geolocator.dart';
import 'package:qxl_core/qxl_core.dart';

/// Why no location fix is available.
enum LocationProblem { permissionDenied, permissionBlocked, serviceOff }

extension LocationProblemText on LocationProblem {
  String get title => switch (this) {
    LocationProblem.serviceOff => 'Location is turned off',
    LocationProblem.permissionDenied => 'Location permission needed',
    LocationProblem.permissionBlocked => 'Location is blocked for QXL',
  };

  String get message => switch (this) {
    LocationProblem.serviceOff =>
      'Turn on location so the patient can follow your journey and arrival can be confirmed at their door.',
    LocationProblem.permissionDenied =>
      'Allow location so the patient can follow your journey and arrival can be confirmed at their door.',
    LocationProblem.permissionBlocked =>
      'Location access was turned off for QXL Collector. Allow it in Settings, then come back.',
  };

  String get action => this == LocationProblem.permissionDenied ? 'Allow location' : 'Turn on location';
}

/// Shares the collector's location with the patient and dispatch only while
/// travelling to an assigned visit. Runs as an Android foreground service
/// with a visible notification; stops on arrival, completion or sign-out.
class LocationSharing extends ChangeNotifier {
  LocationSharing(this._api);

  final ApiClient _api;
  StreamSubscription<Position>? _sub;
  Timer? _flushTimer;
  String? _jobId;
  final List<Map<String, Object?>> _buffer = [];
  Position? _last;
  String? _error;

  String? get activeJobId => _jobId;
  bool get active => _jobId != null;
  Position? get lastPosition => _last;
  String? get error => _error;

  /// One-off fix for start/arrival stamps. Null when unavailable.
  static Future<Position?> currentFix() async => (await prepare()).$1;

  /// Asks for permission if needed (so the collector is always asked), then
  /// for a fix. If device location is off, Android shows its own "Turn on
  /// location" prompt during the request. Returns the fix, or why there is
  /// none so the screen can offer the right way to fix it.
  static Future<(Position?, LocationProblem?)> prepare() async {
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied) return (null, LocationProblem.permissionDenied);
      if (permission == LocationPermission.deniedForever) return (null, LocationProblem.permissionBlocked);
      final fix = await _fix();
      if (fix != null) return (fix, null);
      if (!await Geolocator.isLocationServiceEnabled()) return (null, LocationProblem.serviceOff);
      return (null, null);
    } catch (_) {
      return (null, null);
    }
  }

  static Future<Position?> _fix() async {
    try {
      return await Geolocator.getCurrentPosition(locationSettings: _oneShot());
    } on LocationServiceDisabledException {
      if (!await Geolocator.isLocationServiceEnabled()) return null;
    } catch (_) {
      if (!Platform.isAndroid) return null;
    }
    if (!Platform.isAndroid) return null;
    // Google's fused provider fails when "Location Accuracy" is off or its
    // prompt was declined; plain GPS still works.
    try {
      return await Geolocator.getCurrentPosition(locationSettings: _oneShot(plainGps: true));
    } catch (_) {
      return Geolocator.getLastKnownPosition(forceAndroidLocationManager: true);
    }
  }

  static Future<void> openSettingsFor(LocationProblem problem) => problem == LocationProblem.serviceOff
      ? Geolocator.openLocationSettings()
      : Geolocator.openAppSettings();

  static LocationSettings _oneShot({bool plainGps = false}) => Platform.isAndroid
      ? AndroidSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: const Duration(seconds: 20),
          forceLocationManager: plainGps,
        )
      : const LocationSettings(accuracy: LocationAccuracy.high, timeLimit: Duration(seconds: 20));

  Future<bool> start(String jobId) async {
    if (_jobId == jobId) return true;
    stop();
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
        _error = 'Location permission is needed to share your journey.';
        notifyListeners();
        return false;
      }
      if (!await Geolocator.isLocationServiceEnabled()) {
        _error = 'Turn on location to share your journey with the patient.';
        notifyListeners();
        return false;
      }
      _jobId = jobId;
      _error = null;
      _listen();
      _flushTimer = Timer.periodic(const Duration(seconds: 15), (_) => _flush());
      notifyListeners();
      return true;
    } catch (e) {
      _error = 'Couldn’t start location sharing.';
      _jobId = null;
      notifyListeners();
      return false;
    }
  }

  /// Subscribes to position updates. On Android the fused provider is tried
  /// first; if it errors (Location Accuracy off / prompt declined) we fall
  /// back to plain GPS once instead of silently sharing nothing.
  Timer? _watchdog;
  bool _gotFix = false;

  void _listen({bool plainGps = false}) {
    _gotFix = false;
    // The fused provider can also wait forever for a Google settings prompt
    // that never shows; if nothing arrives soon, switch to plain GPS.
    _watchdog?.cancel();
    if (Platform.isAndroid && !plainGps) {
      _watchdog = Timer(const Duration(seconds: 20), () {
        if (_jobId != null && !_gotFix) unawaited(_switchToGps());
      });
    }
    final LocationSettings settings = Platform.isAndroid
        ? AndroidSettings(
            accuracy: LocationAccuracy.high,
            distanceFilter: 25,
            intervalDuration: const Duration(seconds: 10),
            forceLocationManager: plainGps,
            foregroundNotificationConfig: const ForegroundNotificationConfig(
              notificationTitle: 'Sharing your journey',
              notificationText: 'QXL shares your location with the patient until you arrive.',
              notificationChannelName: 'Journey sharing',
              enableWakeLock: true,
            ),
          )
        : AppleSettings(
            accuracy: LocationAccuracy.high,
            distanceFilter: 25,
            activityType: ActivityType.automotiveNavigation,
            allowBackgroundLocationUpdates: true,
            showBackgroundLocationIndicator: true,
            pauseLocationUpdatesAutomatically: false,
          );
    _sub?.cancel();
    _sub = Geolocator.getPositionStream(locationSettings: settings).listen(
      (p) {
        _watchdog?.cancel();
        _gotFix = true;
        _last = p;
        _buffer.add({
          'lat': p.latitude,
          'lng': p.longitude,
          'accuracy_m': p.accuracy,
          'speed_mps': p.speed,
          'recorded_at': p.timestamp.toUtc().toIso8601String(),
        });
        if (_buffer.length > 60) _buffer.removeRange(0, _buffer.length - 60);
        if (_error != null) _error = null;
        notifyListeners();
      },
      onError: (Object e) {
        if (Platform.isAndroid && !plainGps && _jobId != null) {
          unawaited(_switchToGps());
          return;
        }
        _error = 'Location unavailable';
        notifyListeners();
      },
    );
  }

  /// The plugin hands back its cached stream until the old one is fully
  /// cancelled, so wait for that before subscribing with plain GPS.
  Future<void> _switchToGps() async {
    _watchdog?.cancel();
    final old = _sub;
    _sub = null;
    await old?.cancel();
    await Future<void>.delayed(const Duration(milliseconds: 300));
    if (_jobId != null && _sub == null) _listen(plainGps: true);
  }

  Future<void> _flush() async {
    final job = _jobId;
    if (job == null || _buffer.isEmpty) return;
    final batch = List.of(_buffer);
    try {
      await _api.post('/collector/jobs/$job/location', body: {'points': batch}, decode: (_) {});
      _buffer.removeRange(0, batch.length.clamp(0, _buffer.length));
    } catch (_) {
      // Keep the newest points and try again on the next tick.
    }
  }

  void stop() {
    _watchdog?.cancel();
    _watchdog = null;
    _sub?.cancel();
    _sub = null;
    _flushTimer?.cancel();
    _flushTimer = null;
    if (_jobId != null) unawaited(_flush());
    _jobId = null;
    _buffer.clear();
    notifyListeners();
  }
}
