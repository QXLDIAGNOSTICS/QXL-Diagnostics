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

class LocationUnavailable extends LocationResult {
  const LocationUnavailable(this.message, {this.canOpenSettings = false});
  final String message;
  final bool canOpenSettings;
}

/// One-shot, coarse, foreground location — only after the user asks for it.
/// Nothing is stored; coordinates are sent once to sort centres.
class LocationService {
  const LocationService();

  Future<LocationResult> current({bool precise = false}) async {
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        return const LocationUnavailable('Location is turned off on this device.', canOpenSettings: true);
      }
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied) {
        return const LocationUnavailable('Location permission was not granted.');
      }
      if (permission == LocationPermission.deniedForever) {
        return const LocationUnavailable(
          'Location access is blocked for QXL. You can allow it in Settings.',
          canOpenSettings: true,
        );
      }
      final position = await _position(precise);
      if (position == null) return const LocationUnavailable("Couldn't get your location right now.");
      return LocationFound(position.latitude, position.longitude);
    } catch (_) {
      return const LocationUnavailable("Couldn't get your location right now.");
    }
  }

  /// Google's fused provider fails when the phone's "Location Accuracy" is
  /// off or its prompt is declined; Android's own GPS/network provider still
  /// works, so fall back to it, then to the last known fix.
  static Future<Position?> _position(bool precise) async {
    final accuracy = precise ? LocationAccuracy.high : LocationAccuracy.low;
    try {
      return await Geolocator.getCurrentPosition(
        locationSettings: LocationSettings(accuracy: accuracy, timeLimit: const Duration(seconds: 15)),
      );
    } catch (_) {
      if (!Platform.isAndroid) rethrow;
    }
    try {
      return await Geolocator.getCurrentPosition(
        locationSettings: AndroidSettings(
          accuracy: accuracy,
          timeLimit: const Duration(seconds: 15),
          forceLocationManager: true,
        ),
      );
    } catch (_) {
      return Geolocator.getLastKnownPosition(forceAndroidLocationManager: true);
    }
  }

  Future<void> openSettings() => Geolocator.openAppSettings();
}

final locationServiceProvider = Provider<LocationService>((ref) => const LocationService());
