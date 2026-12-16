"""Application configuration via environment-driven Pydantic settings."""
from __future__ import annotations

from functools import lru_cache
from typing import Annotated

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # App
    ENVIRONMENT: str = "development"
    API_V1_PREFIX: str = "/api/v1"
    PROJECT_NAME: str = "QXL Backend"
    CORS_ORIGINS: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:3000"]
    )
    MAX_UPLOAD_BYTES: int = 25 * 1024 * 1024  # 25 MB
    ALLOWED_UPLOAD_TYPES: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: [
            "application/pdf",
            "image/png",
            "image/jpeg",
            "text/plain",
        ]
    )

    # PostgreSQL
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/appdb"

    # First-party session auth
    FRONTEND_BASE_URL: str = "http://localhost:3000"
    # Used only to build a "View appointment" link in staff assignment emails.
    ADMIN_BASE_URL: str = "https://admin.qxldiagnostics.com"
    # Max concurrent bookings allowed for the same preferred_date + time slot
    # before it's considered full (spreads load, avoids over-promising the lab).
    MAX_BOOKINGS_PER_SLOT: int = 3
    # Bookable time windows offered to patients, as a comma-separated list of
    # labels (e.g. "6:00 AM - 8:00 AM,8:00 AM - 10:00 AM"). Each label is
    # normalised with the same parser POST /bookings uses, and returned by
    # GET /bookings/slot-availability so native clients don't hard-code them.
    # Empty = no server-defined slots (clients should not offer slot picking).
    BOOKING_SLOTS: Annotated[list[str], NoDecode] = Field(default_factory=list)
    SESSION_COOKIE_NAME: str = "qxl_session"
    SESSION_TTL_DAYS: int = 14
    # Idle/inactivity timeout: a session cookie is rejected (forcing re-login)
    # if unused for this many hours, even if the absolute SESSION_TTL_DAYS
    # ceiling hasn't been reached yet. Refreshed (slides forward) on each
    # authenticated request.
    SESSION_IDLE_TIMEOUT_HOURS: int = 24
    # Patients signed in through the QXL patient app (User-Agent "QXLMobile")
    # stay signed in longer, like other health apps: the token sits in the
    # phone's keystore and a 24-hour idle limit signed people out between
    # visits. Staff, collectors and the website keep the limits above.
    PATIENT_APP_SESSION_TTL_DAYS: int = 90
    PATIENT_APP_IDLE_TIMEOUT_DAYS: int = 30
    PASSWORD_MIN_LENGTH: int = 8
    LOGIN_LOCKOUT_THRESHOLD: int = 5
    LOGIN_LOCKOUT_MINUTES: int = 15
    OTP_LENGTH: int = 8
    OTP_TTL_SECONDS: int = 300
    OTP_MAX_ATTEMPTS: int = 5
    LOGIN_CHALLENGE_TTL_SECONDS: int = 900

    # SMS (Nettyfish SmartSMS)
    NETTYFISH_BASE_URL: str = "https://sms.nettyfish.com"
    NETTYFISH_API_KEY: str = ""
    NETTYFISH_CLIENT_ID: str = ""
    NETTYFISH_SENDER_ID: str = ""
    NETTYFISH_PRINCIPLE_ENTITY_ID: str = ""
    NETTYFISH_TEMPLATE_ID: str = ""  # used for OTP SMS
    NETTYFISH_SERVICE_ID: str = ""
    NETTYFISH_VALIDITY_PERIOD: str = "5m"

    # Per-notification-type DLT template IDs (India TRAI/DLT requires each
    # distinct SMS wording to be pre-registered and approved with its own
    # template ID — see NETTYFISH_DLT_TEMPLATES.md for the exact copy to
    # submit for approval). Leave blank to skip sending that type of SMS
    # (falls back to a dev log) until the template is approved.
    NETTYFISH_TEMPLATE_ID_BOOKING_RECEIVED: str = ""
    NETTYFISH_TEMPLATE_ID_CONFIRMATION: str = ""
    NETTYFISH_TEMPLATE_ID_PAYMENT: str = ""
    NETTYFISH_TEMPLATE_ID_REMINDER: str = ""
    NETTYFISH_TEMPLATE_ID_RESCHEDULE: str = ""
    NETTYFISH_TEMPLATE_ID_CANCELLATION: str = ""
    NETTYFISH_TEMPLATE_ID_OFFER: str = ""
    NETTYFISH_TEMPLATE_ID_WELCOME: str = ""
    NETTYFISH_TEMPLATE_ID_PAYMENT_FAILED: str = ""
    NETTYFISH_TEMPLATE_ID_PAYMENT_REMINDER: str = ""
    NETTYFISH_TEMPLATE_ID_MARKETING: str = ""
    # Generic free-text template for ad-hoc staff messages, e.g. a DLT
    # template registered as "Dear Customer, {#var#} - QXL Diagnostics".
    NETTYFISH_TEMPLATE_ID_CUSTOM: str = ""

    # Shared admin key required during admin OTP verification.
    ADMIN_ACCESS_KEY: str = ""
    ADMIN_SUPER_IDENTIFIERS: Annotated[list[str], NoDecode] = Field(default_factory=list)

    # Email (SMTP) — used as a secondary channel for OTP/notifications.
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = "no-reply@qxldiagnostics.com"
    SMTP_USE_TLS: bool = True

    # Razorpay
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""
    # Home sample collection fee (rupees) added to an order when the checkout
    # page requests it (the /book page shows this fee) and the order's item
    # total is below the free-collection threshold. 0 disables the fee.
    HOME_COLLECTION_FEE: int = 150
    HOME_COLLECTION_FREE_ABOVE: int = 499

    # QXL Collect — home visits, dispatch, field app, reports
    # Visits one collector can serve in one slot window.
    VISITS_PER_COLLECTOR_PER_SLOT: int = 3
    # Capacity per slot for a zone that has no collector rosters yet (0 = none).
    HOME_VISIT_DEFAULT_SLOT_CAPACITY: int = 0
    HOME_VISIT_BOOKING_DAYS: int = 14
    # An unpaid online home-visit booking holds its slot this long; after
    # that the slot is offered to others until the payment arrives.
    VISIT_PAYMENT_HOLD_MINUTES: int = 30
    # Version of the consent/privacy text patients accept when booking.
    CONSENT_VERSION: str = "2026-11"
    # Live location older than this is not shown to patients.
    LOCATION_FRESHNESS_SECONDS: int = 600
    # Straight-line ETA estimate speed (no routing provider configured).
    ETA_AVERAGE_SPEED_KMH: float = 18.0
    UNACKNOWLEDGED_ALERT_MINUTES: int = 15
    # A collector may mark arrival only within this distance of the patient's
    # map pin (when the address has one), unless they give dispatch a reason.
    ARRIVAL_RADIUS_METRES: int = 100
    # Masked calling (Exotel click-to-call). When all four are set, collector
    # and patient call each other through the QXL virtual number and neither
    # side sees the other's phone number. Otherwise the app dials directly.
    EXOTEL_ACCOUNT_SID: str = ""
    EXOTEL_API_KEY: str = ""
    EXOTEL_API_TOKEN: str = ""
    EXOTEL_CALLER_ID: str = ""
    EXOTEL_SUBDOMAIN: str = "api.in.exotel.com"
    EXOTEL_RECORD_CALLS: bool = False
    EXOTEL_TIME_LIMIT_SECONDS: int = 600
    REPORT_LINK_TTL_SECONDS: int = 300
    # Firebase Cloud Messaging (HTTP v1). Paste the service-account JSON.
    FCM_SERVICE_ACCOUNT_JSON: str = ""
    # Dev-only fallback for private files when Supabase is not configured.
    LOCAL_STORAGE_DIR: str = ""
    LOCAL_STORAGE_SIGNING_KEY: str = ""
    LOCAL_STORAGE_PUBLIC_BASE: str = "http://localhost:8000"

    # Prescriptions
    PRESCRIPTION_MONTHLY_UPLOAD_LIMIT: int = 5

    # Supabase
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_BUCKET: str = "user-files"

    # Cloudinary — used for public, permanent CMS images (doctor photos, banner
    # art, blog cover images, etc.) uploaded from the admin panel. Supabase
    # storage above stays reserved for private, per-user files (prescriptions).
    # Either set the three fields below individually, OR set CLOUDINARY_URL to
    # the single combined value Cloudinary's dashboard shows you
    # ("cloudinary://<api_key>:<api_secret>@<cloud_name>") — it is parsed
    # automatically in `_parse_cloudinary_url` below.
    CLOUDINARY_URL: str = ""
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""
    CLOUDINARY_UPLOAD_FOLDER: str = "qxl"
    MAX_IMAGE_UPLOAD_BYTES: int = 8 * 1024 * 1024  # 8 MB

    # OpenAI
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"
    OPENAI_EMBEDDING_MODEL: str = "text-embedding-3-small"
    EMBEDDING_DIM: int = 1536
    RAG_TOP_K: int = 5
    CHAT_HISTORY_LIMIT: int = 10

    @field_validator(
        "CORS_ORIGINS",
        "ALLOWED_UPLOAD_TYPES",
        "ADMIN_SUPER_IDENTIFIERS",
        "BOOKING_SLOTS",
        mode="before",
    )
    @classmethod
    def _split_csv(cls, v: object) -> object:
        """Allow comma-separated env strings for list fields."""
        if isinstance(v, str):
            return [item.strip() for item in v.split(",") if item.strip()]
        return v

    @model_validator(mode="after")
    def _parse_cloudinary_url(self) -> "Settings":
        """Populate CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET from CLOUDINARY_URL
        (format: cloudinary://<api_key>:<api_secret>@<cloud_name>) if the
        individual fields weren't set explicitly.
        """
        if self.CLOUDINARY_URL and not (
            self.CLOUDINARY_CLOUD_NAME and self.CLOUDINARY_API_KEY and self.CLOUDINARY_API_SECRET
        ):
            try:
                without_scheme = self.CLOUDINARY_URL.split("://", 1)[1]
                creds, cloud_name = without_scheme.split("@", 1)
                api_key, api_secret = creds.split(":", 1)
                self.CLOUDINARY_CLOUD_NAME = self.CLOUDINARY_CLOUD_NAME or cloud_name
                self.CLOUDINARY_API_KEY = self.CLOUDINARY_API_KEY or api_key
                self.CLOUDINARY_API_SECRET = self.CLOUDINARY_API_SECRET or api_secret
            except (IndexError, ValueError):
                pass
        return self

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() in {"production", "prod"}


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
