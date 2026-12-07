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

/// Shares the collector's location for the length of a trip: travelling to
/// the visit, at the door, and carrying the samples until they're handed
/// over (the patient sees it only until arrival; dispatch sees the whole
/// trip, which is how distance and time are measured). Runs as an Android
/// foreground service with a visible notification; stops when the server
/// says the trip is over, or on sign-out.
class LocationSharing extends ChangeNotifier {
  LocationSharing(this._api);

  final ApiClient _api;
  StreamSubscription<Position>? _sub;
  Timer? _flushTimer;
  String? _jobId;
  final List<Map<String, Object?>> _buffer = [];
  Position? _last;
  String? _error;
  DateTime? _lastSentAt;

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

  static Future<void> openSettingsFor(LocationProblem problem) =>
      problem == LocationProblem.serviceOff ? Geolocator.openLocationSettings() : Geolocator.openAppSettings();

  static LocationSettings _oneShot({bool plainGps = false}) => Platform.isAndroid
      ? AndroidSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: const Duration(seconds: 20),
          forceLocationManager: plainGps,
        )
      : const LocationSettings(accuracy: LocationAccuracy.high, timeLimit: Duration(seconds: 20));

  /// Matches sharing to what the server says should be shared right now
  /// (after an app restart, or when a trip ends on another screen).
  Future<void> ensure(String? jobId) async {
    if (jobId == null) {
      if (active) stop();
      return;
    }
    if (_jobId == jobId) return;
    // Don't prompt here: only resume if location is already allowed.
    final permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.always || permission == LocationPermission.whileInUse) {
      await start(jobId);
    }
  }

  Future<bool> start(String jobId) async {
    if (_jobId == jobId) return true;
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
        stop();
        _error = 'Location permission is needed to share your journey.';
        notifyListeners();
        return false;
      }
      // Another caller (the profile refresh) may have started it meanwhile.
      if (_jobId == jobId) return true;
      stop();
      _jobId = jobId;
      _error = await Geolocator.isLocationServiceEnabled()
          ? null
          : 'Location is turned off. Turn it on to share your journey.';
      _listen();
      // Every 15 s: send what's buffered (or a "still here" ping), and
      // restart the stream if it died, e.g. after location was turned off
      // and on again.
      _flushTimer = Timer.periodic(const Duration(seconds: 15), (_) {
        unawaited(_flush());
        unawaited(_heal());
      });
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
  DateTime? _streamStartedAt;

  void _listen({bool plainGps = false}) {
    _gotFix = false;
    _streamStartedAt = DateTime.now();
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
              notificationTitle: 'Sharing your trip',
              notificationText:
                  'With QXL dispatch until the samples are handed over, and with the patient until you arrive.',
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
    if (job == null) return;
    final now = DateTime.now();
    // Standing still sends nothing (distance filter), so the live map would
    // call the location stale: repeat the last fix as a "still here" ping.
    if (_buffer.isEmpty &&
        _last != null &&
        (_lastSentAt == null || now.difference(_lastSentAt!) > const Duration(seconds: 45))) {
      final p = _last!;
      _buffer.add({
        'lat': p.latitude,
        'lng': p.longitude,
        'accuracy_m': p.accuracy,
        'recorded_at': now.toUtc().toIso8601String(),
      });
    }
    if (_buffer.isEmpty) return;
    final batch = List.of(_buffer);
    try {
      await _api.post('/collector/jobs/$job/location', body: {'points': batch}, decode: (_) {});
      _buffer.removeRange(0, batch.length.clamp(0, _buffer.length));
      _lastSentAt = now;
    } catch (_) {
      // Keep the newest points and try again on the next tick.
    }
  }

  /// Restarts a stream that failed or never delivered a fix (e.g. location
  /// was off and has been turned back on). Standing still is not a failure:
  /// the distance filter just sends nothing, and [_flush] covers that.
  Future<void> _heal() async {
    if (_jobId == null) return;
    final started = _streamStartedAt;
    final silent = !_gotFix && started != null && DateTime.now().difference(started) > const Duration(seconds: 60);
    if (_error == null && _sub != null && !silent) return;
    if (!await Geolocator.isLocationServiceEnabled()) {
      if (_error == null) {
        _error = 'Location is turned off. Turn it on to share your journey.';
        notifyListeners();
      }
      return;
    }
    final old = _sub;
    _sub = null;
    await old?.cancel();
    if (_jobId == null || _sub != null) return;
    _error = null;
    _listen();
    notifyListeners();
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
    _lastSentAt = null;
    _streamStartedAt = null;
    _error = null;
    notifyListeners();
  }
}
