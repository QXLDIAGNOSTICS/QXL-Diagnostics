"""ORM models. Import all models here so Alembic can discover them."""
from app.db.base import Base
from app.models.booking import Booking
from app.models.catalog import Center, HealthPackage, TestCatalog
from app.models.collect import (
    CollectEvent,
    CollectionJob,
    CollectorLocation,
    CollectorProfile,
    DeviceToken,
    HomeVisit,
    IdempotencyRecord,
    InboxMessage,
    LabReport,
    LisSyncTask,
    PatientAddress,
    PatientProfile,
    ReferralLab,
    ReferralLabMember,
    ReportAccessLog,
    ServiceArea,
    ServiceZone,
    SlotCapacityRule,
    Specimen,
    TransportManifest,
    VisitPayment,
)
from app.models.contact_optout import ContactOptOut
from app.models.content import FAQ, Banner, BlogPost, ContentBlock, Doctor, Speciality
from app.models.conversation import Conversation, Message
from app.models.doc_chunk import DocChunk
from app.models.file import FileRecord
from app.models.lead import CollaborationLead, ContactInquiry
from app.models.login_challenge import LoginChallenge
from app.models.password_reset import PasswordReset
from app.models.notification import BookingNotification
from app.models.notification_rule import NotificationRule
from app.models.payment import Payment
from app.models.prescription import Prescription
from app.models.role import CustomRole
from app.models.session import Session
from app.models.user import User

__all__ = [
    "Base",
    "User",
    "FileRecord",
    "Conversation",
    "Message",
    "DocChunk",
    "Session",
    "LoginChallenge",
    "PasswordReset",
    "Payment",
    "BookingNotification",
    "NotificationRule",
    "CustomRole",
    "Center",
    "HealthPackage",
    "TestCatalog",
    "Booking",
    "Prescription",
    "CollaborationLead",
    "ContactInquiry",
    "Doctor",
    "Speciality",
    "Banner",
    "BlogPost",
    "FAQ",
    "ContentBlock",
    "ContactOptOut",
    "PatientProfile",
    "PatientAddress",
    "ServiceArea",
    "ServiceZone",
    "SlotCapacityRule",
    "CollectorProfile",
    "HomeVisit",
    "CollectionJob",
    "CollectorLocation",
    "Specimen",
    "TransportManifest",
    "VisitPayment",
    "LabReport",
    "ReportAccessLog",
    "CollectEvent",
    "IdempotencyRecord",
    "DeviceToken",
    "InboxMessage",
    "LisSyncTask",
    "ReferralLab",
    "ReferralLabMember",
]
