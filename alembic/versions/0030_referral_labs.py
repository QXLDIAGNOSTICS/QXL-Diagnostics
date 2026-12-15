"""Referral (partner) labs: labs, their connected app accounts, and referral
orders on home visits. Tubes a lab sends in itself have no collector job.

Revision ID: 0030_referral_labs
Revises: 0029_razorpay_webhook_events
"""

from __future__ import annotations

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision = "0030_referral_labs"
down_revision = "0029_razorpay_webhook_events"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "referral_labs",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(160), nullable=False),
        sa.Column("code", sa.String(16), nullable=False, unique=True),
        sa.Column("contact_name", sa.String(120), nullable=True),
        sa.Column("phone", sa.String(20), nullable=True),
        sa.Column("email", sa.String(254), nullable=True),
        sa.Column("house", sa.String(200), nullable=False),
        sa.Column("street", sa.String(200), nullable=True),
        sa.Column("locality", sa.String(120), nullable=False),
        sa.Column("city", sa.String(60), nullable=False, server_default="Bengaluru"),
        sa.Column("pincode", sa.String(6), nullable=False),
        sa.Column("landmark", sa.String(200), nullable=True),
        sa.Column("lat", sa.Float(), nullable=True),
        sa.Column("lng", sa.Float(), nullable=True),
        sa.Column("discount_percent", sa.Float(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column(
            "created_by_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.CheckConstraint(
            "discount_percent >= 0 AND discount_percent <= 100", name="ck_referral_lab_discount"
        ),
    )
    op.create_index("ix_referral_labs_name", "referral_labs", ["name"])
    op.create_table(
        "referral_lab_members",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "lab_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("referral_labs.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
            unique=True,
        ),
        sa.Column(
            "connected_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
    )
    op.create_index("ix_referral_lab_members_lab_id", "referral_lab_members", ["lab_id"])
    op.add_column(
        "home_visits",
        sa.Column(
            "referral_lab_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("referral_labs.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )
    op.create_index("ix_home_visits_referral_lab_id", "home_visits", ["referral_lab_id"])
    op.add_column("home_visits", sa.Column("referral_mode", sa.String(10), nullable=True))
    op.add_column(
        "home_visits",
        sa.Column(
            "referred_by_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )
    op.add_column("home_visits", sa.Column("lab_patient_ref", sa.String(60), nullable=True))
    op.add_column(
        "home_visits", sa.Column("referral_catalogue_paise", sa.Integer(), nullable=True)
    )
    op.alter_column("specimens", "job_id", existing_type=postgresql.UUID(as_uuid=True), nullable=True)


def downgrade() -> None:
    op.execute("DELETE FROM specimens WHERE job_id IS NULL")
    op.alter_column("specimens", "job_id", existing_type=postgresql.UUID(as_uuid=True), nullable=False)
    op.drop_column("home_visits", "referral_catalogue_paise")
    op.drop_column("home_visits", "lab_patient_ref")
    op.drop_column("home_visits", "referred_by_id")
    op.drop_column("home_visits", "referral_mode")
    op.drop_index("ix_home_visits_referral_lab_id", table_name="home_visits")
    op.drop_column("home_visits", "referral_lab_id")
    op.drop_index("ix_referral_lab_members_lab_id", table_name="referral_lab_members")
    op.drop_table("referral_lab_members")
    op.drop_index("ix_referral_labs_name", table_name="referral_labs")
    op.drop_table("referral_labs")
