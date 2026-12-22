import 'dart:async';
import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

import '../config/app_config.dart';
import 'api_exception.dart';
import 'session_store.dart';

typedef JsonDecoder<T> = T Function(Object? json);

/// Online/offline as seen by the app's own requests: offline after a request
/// can't reach the server, online again on the next answer. While offline it
/// checks the server every [retryEvery] so it notices when the network is
/// back without waiting for the user.
class ConnectionStatus extends ChangeNotifier {
  ConnectionStatus({required this.probe, this.retryEvery = const Duration(seconds: 8)});

  /// Whether the server answers now.
  final Future<bool> Function() probe;
  final Duration retryEvery;
  bool _online = true;
  Timer? _retry;

  bool get online => _online;

  void lost() {
    if (!_online) return;
    _online = false;
    _retry ??= Timer.periodic(retryEvery, (_) async {
      if (await probe()) reached();
    });
    notifyListeners();
  }

  void reached() {
    _retry?.cancel();
    _retry = null;
    if (_online) return;
    _online = true;
    notifyListeners();
  }

  @override
  void dispose() {
    _retry?.cancel();
    super.dispose();
  }
}

/// Thin wrapper over Dio that speaks the QXL FastAPI contract:
/// session cookie handling, the error envelope, multipart and SSE.
class ApiClient {
  ApiClient({
    required String baseUrl,
    required this.session,
    String userAgent = 'QXLMobile',
    HttpClientAdapter? adapter,
  }) : _dio = Dio(
         BaseOptions(
           baseUrl: baseUrl,
           connectTimeout: const Duration(seconds: 15),
           receiveTimeout: const Duration(seconds: 30),
           sendTimeout: const Duration(seconds: 30),
           headers: {'Accept': 'application/json', 'User-Agent': userAgent},
           responseType: ResponseType.json,
         ),
       ) {
    if (adapter != null) _dio.httpClientAdapter = adapter;
    // A bare client (no interceptors) for asking the server whether a
    // session still exists after a 401.
    final probe = Dio(_dio.options.copyWith());
    if (adapter != null) probe.httpClientAdapter = adapter;
    _dio.interceptors.add(SessionCookieInterceptor(session, isSessionGone: (token) => sessionGone(probe, token)));
    connection = ConnectionStatus(probe: () => _reachable(probe));
    _dio.interceptors.add(
      InterceptorsWrapper(
        onResponse: (response, handler) {
          connection.reached();
          handler.next(response);
        },
        onError: (error, handler) {
          switch (error.type) {
            case DioExceptionType.connectionError:
            case DioExceptionType.connectionTimeout:
              connection.lost();
            case DioExceptionType.badResponse:
              connection.reached();
            default:
          }
          handler.next(error);
        },
      ),
    );
  }

  /// Whether the server could be reached last time the app tried.
  late final ConnectionStatus connection;

  static Future<bool> _reachable(Dio probe) async {
    try {
      await probe.get<Object?>('/health', options: Options(validateStatus: (_) => true));
      return true;
    } catch (_) {
      return false;
    }
  }

  /// Asks `GET /auth/me` whether [token] is still a live session.
  ///
  /// `true` only when the server answers that it isn't (`200 null` or 401).
  /// A network failure or server error is not proof of anything, so it
  /// returns `false` and the session is kept.
  static Future<bool> sessionGone(Dio probe, String token) async {
    try {
      final r = await probe.get<Object?>(
        '/auth/me',
        options: Options(
          headers: {'Cookie': '${ApiContract.sessionCookieName}=$token'},
          validateStatus: (_) => true,
        ),
      );
      if (r.statusCode == 401) return true;
      return r.statusCode == 200 && r.data == null;
    } catch (_) {
      return false;
    }
  }

  final Dio _dio;
  final SessionStore session;

  Future<T> get<T>(
    String path, {
    Map<String, dynamic>? query,
    required JsonDecoder<T> decode,
    CancelToken? cancelToken,
  }) => _send(() => _dio.get<Object?>(path, queryParameters: _clean(query), cancelToken: cancelToken), decode);

  Future<T> post<T>(
    String path, {
    Object? body,
    Map<String, dynamic>? query,
    required JsonDecoder<T> decode,
    CancelToken? cancelToken,
    Map<String, String>? headers,
  }) => _send(
    () => _dio.post<Object?>(
      path,
      data: body,
      queryParameters: _clean(query),
      cancelToken: cancelToken,
      options: headers == null ? null : Options(headers: headers),
    ),
    decode,
  );

  /// Raw JSON POST returning the status code too (used by offline queues
  /// that need to distinguish "rejected" from "try again later").
  Future<({int status, Object? body})> postRaw(String path, {Object? body, Map<String, String>? headers}) async {
    try {
      final r = await _dio.post<Object?>(
        path,
        data: body,
        options: Options(headers: headers),
      );
      return (status: r.statusCode ?? 200, body: r.data);
    } on DioException catch (e) {
      throw ApiException.fromDio(e);
    }
  }

  Future<T> patch<T>(String path, {Object? body, required JsonDecoder<T> decode}) =>
      _send(() => _dio.patch<Object?>(path, data: body), decode);

  Future<void> delete(String path) => _send(() => _dio.delete<Object?>(path), (_) {});

  /// Multipart upload of a single file field named `file`.
  Future<T> upload<T>(
    String path, {
    required String filePath,
    required String filename,
    required String mimeType,
    required JsonDecoder<T> decode,
    void Function(int sent, int total)? onProgress,
    CancelToken? cancelToken,
  }) async {
    final form = FormData.fromMap({
      'file': await MultipartFile.fromFile(filePath, filename: filename, contentType: DioMediaType.parse(mimeType)),
    });
    return _send(
      () => _dio.post<Object?>(
        path,
        data: form,
        cancelToken: cancelToken,
        onSendProgress: onProgress,
        options: Options(sendTimeout: const Duration(minutes: 3), receiveTimeout: const Duration(minutes: 2)),
      ),
      decode,
    );
  }

  /// Opens a `text/event-stream` POST and yields each `data:` payload.
  ///
  /// Non-2xx responses are read fully and surfaced as [ApiException] (e.g.
  /// the chat endpoint's `429 chat_limit_reached` envelope).
  Stream<String> postEventStream(String path, {Object? body, CancelToken? cancelToken}) async* {
    final Response<ResponseBody> response;
    try {
      response = await _dio.post<ResponseBody>(
        path,
        data: body,
        cancelToken: cancelToken,
        options: Options(
          responseType: ResponseType.stream,
          receiveTimeout: const Duration(minutes: 2),
          headers: {'Accept': 'text/event-stream'},
          validateStatus: (_) => true,
        ),
      );
    } on DioException catch (e) {
      throw ApiException.fromDio(e);
    }

    final status = response.statusCode ?? 0;
    final stream = response.data!.stream.cast<List<int>>().transform(utf8.decoder);
    if (status < 200 || status >= 300) {
      final raw = await stream.join();
      Object? parsed;
      try {
        parsed = jsonDecode(raw);
      } catch (_) {
        parsed = null;
      }
      throw ApiException.fromResponse(status, parsed);
    }

    try {
      yield* parseServerSentEvents(stream);
    } on DioException catch (e) {
      throw ApiException.fromDio(e);
    }
  }

  Future<T> _send<T>(Future<Response<Object?>> Function() request, JsonDecoder<T> decode) async {
    try {
      final response = await request();
      return decode(response.data);
    } on DioException catch (e) {
      throw ApiException.fromDio(e);
    } on TypeError {
      throw const ApiException(
        kind: ApiErrorKind.unknown,
        message: 'Received an unexpected response from QXL. Please update the app or try again later.',
      );
    } on FormatException {
      throw const ApiException(
        kind: ApiErrorKind.unknown,
        message: 'Received an unexpected response from QXL. Please try again later.',
      );
    }
  }

  static Map<String, dynamic>? _clean(Map<String, dynamic>? query) {
    if (query == null) return null;
    final result = <String, dynamic>{};
    query.forEach((key, value) {
      if (value != null && value != '') result[key] = value;
    });
    return result;
  }
}

/// Splits an SSE text stream into the payloads of its `data:` lines.
/// Multi-line events are joined with `\n`; comments and other fields are
/// ignored, matching the backend's single-line `data: {...}` events.
Stream<String> parseServerSentEvents(Stream<String> chunks) async* {
  final buffer = StringBuffer();
  final dataLines = <String>[];
  await for (final chunk in chunks) {
    buffer.write(chunk);
    var text = buffer.toString();
    var newline = text.indexOf('\n');
    while (newline != -1) {
      var line = text.substring(0, newline);
      text = text.substring(newline + 1);
      if (line.endsWith('\r')) line = line.substring(0, line.length - 1);
      if (line.isEmpty) {
        if (dataLines.isNotEmpty) {
          yield dataLines.join('\n');
          dataLines.clear();
        }
      } else if (line.startsWith('data:')) {
        final value = line.substring(5);
        dataLines.add(value.startsWith(' ') ? value.substring(1) : value);
      }
      newline = text.indexOf('\n');
    }
    buffer
      ..clear()
      ..write(text);
  }
  final rest = buffer.toString().trim();
  if (rest.startsWith('data:')) {
    final value = rest.substring(5);
    dataLines.add(value.startsWith(' ') ? value.substring(1) : value);
  }
  if (dataLines.isNotEmpty) yield dataLines.join('\n');
}

/// Replays the stored session cookie and captures new/cleared ones.
class SessionCookieInterceptor extends Interceptor {
  SessionCookieInterceptor(this._session, {this.isSessionGone});

  final SessionStore _session;

  /// Confirms a 401 really means the session is gone. Without it every 401
  /// signs the user out.
  final Future<bool> Function(String token)? isSessionGone;

  /// One check per token, shared by requests that fail together.
  final Map<String, Future<bool>> _checks = {};

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    final token = _session.token;
    if (token != null && token.isNotEmpty) {
      options.headers['Cookie'] = '${ApiContract.sessionCookieName}=$token';
      options.extra['qxl.sentSession'] = token;
    }
    handler.next(options);
  }

  @override
  Future<void> onResponse(Response<dynamic> response, ResponseInterceptorHandler handler) async {
    await _capture(response.headers);
    handler.next(response);
  }

  @override
  Future<void> onError(DioException err, ErrorInterceptorHandler handler) async {
    final response = err.response;
    if (response != null) {
      await _capture(response.headers);
      // The server may have rejected the cookie we sent (expired, idle or
      // revoked). But 401 also answers a wrong code or password, or a failed
      // payment check, while the session is fine: only forget the session
      // when the server confirms it's gone, and only if it is still the one
      // this request carried (not a newer sign-in).
      final sent = err.requestOptions.extra['qxl.sentSession'];
      if (response.statusCode == 401 && sent is String && sent == _session.token && await _gone(sent)) {
        if (_session.token == sent) await _session.clear();
      }
    }
    handler.next(err);
  }

  Future<bool> _gone(String token) {
    final check = isSessionGone;
    if (check == null) return Future.value(true);
    return _checks.putIfAbsent(
      token,
      // A block body: returning the removed future would make it wait on itself.
      () => check(token).whenComplete(() {
        _checks.remove(token);
      }),
    );
  }

  Future<void> _capture(Headers headers) async {
    final cookies = headers.map['set-cookie'];
    if (cookies == null) return;
    for (final raw in cookies) {
      final parsed = parseSessionCookie(raw);
      if (parsed == null) continue;
      if (parsed.isEmpty) {
        await _session.clear();
      } else {
        await _session.save(parsed);
      }
    }
  }
}

/// Returns the `qxl_session` value from a `Set-Cookie` header, `''` when the
/// header deletes the cookie, or `null` when it is about another cookie.
String? parseSessionCookie(String header) {
  final parts = header.split(';');
  final pair = parts.first.trim();
  final eq = pair.indexOf('=');
  if (eq <= 0) return null;
  if (pair.substring(0, eq).trim() != ApiContract.sessionCookieName) return null;

  var value = pair.substring(eq + 1).trim();
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    value = value.substring(1, value.length - 1);
  }
  for (final attribute in parts.skip(1)) {
    final attr = attribute.trim().toLowerCase();
    if (attr == 'max-age=0' || attr.startsWith('max-age=-')) return '';
    if (attr.startsWith('expires=')) {
      final expires = _tryParseHttpDate(attribute.trim().substring(8));
      if (expires != null && expires.isBefore(DateTime.now().toUtc())) return '';
    }
  }
  return value;
}

DateTime? _tryParseHttpDate(String value) {
  // RFC 1123, e.g. "Thu, 01 Jan 1970 00:00:00 GMT".
  final match = RegExp(r'(\d{1,2})[ -]([A-Za-z]{3})[ -](\d{4}) (\d{2}):(\d{2}):(\d{2})').firstMatch(value);
  if (match == null) return null;
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  final month = months.indexOf(match.group(2)!.toLowerCase()) + 1;
  if (month == 0) return null;
  return DateTime.utc(
    int.parse(match.group(3)!),
    month,
    int.parse(match.group(1)!),
    int.parse(match.group(4)!),
    int.parse(match.group(5)!),
    int.parse(match.group(6)!),
  );
}
