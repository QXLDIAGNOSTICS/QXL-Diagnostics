import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';

sealed class LocationResult {
  const LocationResult();
}

class LocationFound extends LocationResult {
  const LocationFound(this.lat, this.lng);
  final double lat;
  final double lng;
}

/// What the user can do about a missing location.
enum LocationFix {
  none,

  /// Permission permanently denied: open this app's settings.
  appSettings,

  /// Device location (GPS) is switched off: open the location settings.
  locationSettings,
}

class LocationUnavailable extends LocationResult {
  const LocationUnavailable(this.message, {this.fix = LocationFix.none});
  final String message;
  final LocationFix fix;
  bool get canOpenSettings => fix != LocationFix.none;
}

/// One-shot foreground location — only after the user asks for it.
/// Nothing is stored; coordinates are used once (sort centres, place a pin).
class LocationService {
  const LocationService();

  /// Order matters: ask for permission first (so the user is always asked),
  /// then request a fix. If device location is off, Android shows its own
  /// "Turn on location" prompt during the request; only if that is declined
  /// (or unavailable) do we report it, with a way to open the settings.
  Future<LocationResult> current({bool precise = false}) async {
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied) {
        return const LocationUnavailable('Location permission was not granted. Tap the location button to allow it.');
      }
      if (permission == LocationPermission.deniedForever) {
        return const LocationUnavailable(
          'Location access is blocked for QXL. Allow it in Settings.',
          fix: LocationFix.appSettings,
        );
      }
      final position = await _position(precise);
      if (position != null) return LocationFound(position.latitude, position.longitude);
      if (!await Geolocator.isLocationServiceEnabled()) {
        return const LocationUnavailable('Location is turned off on this phone.', fix: LocationFix.locationSettings);
      }
      return const LocationUnavailable("Couldn't get your location right now. Try again outdoors or near a window.");
    } catch (_) {
      return const LocationUnavailable("Couldn't get your location right now.");
    }
  }

  /// Google's fused provider first: it also shows Android's "Turn on
  /// location" prompt when device location is off. It fails when the phone's
  /// "Location Accuracy" is off or its prompt is declined; Android's own
  /// GPS/network provider still works then, so fall back to it, then to the
  /// last known fix. Never falls back when device location is off.
  static Future<Position?> _position(bool precise) async {
    final accuracy = precise ? LocationAccuracy.high : LocationAccuracy.low;
    try {
      return await Geolocator.getCurrentPosition(
        locationSettings: LocationSettings(accuracy: accuracy, timeLimit: const Duration(seconds: 20)),
      );
    } on LocationServiceDisabledException {
      if (!await Geolocator.isLocationServiceEnabled()) return null;
    } catch (_) {
      if (!Platform.isAndroid) return null;
    }
    if (!Platform.isAndroid) return null;
    try {
      return await Geolocator.getCurrentPosition(
        locationSettings: AndroidSettings(
          accuracy: accuracy,
          timeLimit: const Duration(seconds: 20),
          forceLocationManager: true,
        ),
      );
    } catch (_) {
      return Geolocator.getLastKnownPosition(forceAndroidLocationManager: true);
    }
  }

  Future<void> openSettings([LocationFix fix = LocationFix.appSettings]) async {
    if (fix == LocationFix.locationSettings) {
      await Geolocator.openLocationSettings();
    } else {
      await Geolocator.openAppSettings();
    }
  }
}

final locationServiceProvider = Provider<LocationService>((ref) => const LocationService());
