"""Geofenced service zones and admin slot-capacity rules.

Revision ID: 0027_zones_and_slot_rules
Revises: 0026_account_security
"""

from __future__ import annotations

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision = "0027_zones_and_slot_rules"
down_revision = "0026_account_security"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "service_zones",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("code", sa.String(40), nullable=False),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("polygon", sa.JSON(), nullable=True),
        sa.Column("center_lat", sa.Float(), nullable=True),
        sa.Column("center_lng", sa.Float(), nullable=True),
        sa.Column("radius_km", sa.Float(), nullable=True),
        sa.Column("collection_fee_paise", sa.Integer(), nullable=True),
        sa.Column(
            "lab_center_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("centers.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_index("ix_service_zones_code", "service_zones", ["code"], unique=True)

    op.create_table(
        "slot_capacity_rules",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("scope", sa.String(10), nullable=False),
        sa.Column("zone", sa.String(40), nullable=True),
        sa.Column(
            "center_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("centers.id", ondelete="CASCADE"),
            nullable=True,
        ),
        sa.Column("rule_date", sa.Date(), nullable=True),
        sa.Column("weekday", sa.Integer(), nullable=True),
        sa.Column("slot_label", sa.String(40), nullable=True),
        sa.Column("capacity", sa.Integer(), nullable=False),
        sa.Column("note", sa.String(200), nullable=True),
        sa.Column(
            "created_by_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint("scope IN ('home', 'centre')", name="ck_slot_rules_scope"),
        sa.CheckConstraint("capacity >= 0", name="ck_slot_rules_capacity"),
        sa.CheckConstraint(
            "weekday IS NULL OR (weekday >= 0 AND weekday <= 6)", name="ck_slot_rules_weekday"
        ),
        sa.CheckConstraint(
            "NOT (rule_date IS NOT NULL AND weekday IS NOT NULL)",
            name="ck_slot_rules_date_or_weekday",
        ),
        sa.CheckConstraint(
            "(scope = 'home' AND zone IS NOT NULL AND center_id IS NULL)"
            " OR (scope = 'centre' AND center_id IS NOT NULL AND zone IS NULL)",
            name="ck_slot_rules_target",
        ),
    )
    op.create_index("ix_slot_rules_lookup", "slot_capacity_rules", ["scope", "zone", "center_id"])
    # One rule per exact target; NULLs are treated as equal so "all days,
    # all slots" can only exist once per zone or centre.
    op.execute(
        "CREATE UNIQUE INDEX uq_slot_rules_target ON slot_capacity_rules ("
        "scope, coalesce(zone, ''), coalesce(center_id, '00000000-0000-0000-0000-000000000000'::uuid), "
        "coalesce(rule_date, '1900-01-01'::date), coalesce(weekday, -1), coalesce(slot_label, ''))"
    )

    # Every zone already used by PIN codes or collectors becomes a zone row
    # (no geofence yet), so existing service areas keep working unchanged.
    op.execute(
        "INSERT INTO service_zones (id, code, name) "
        "SELECT gen_random_uuid(), z, initcap(z) FROM ("
        "  SELECT zone AS z FROM service_areas UNION SELECT zone FROM collector_profiles"
        ") s WHERE z IS NOT NULL AND z <> '' ON CONFLICT (code) DO NOTHING"
    )


def downgrade() -> None:
    op.drop_index("uq_slot_rules_target", table_name="slot_capacity_rules")
    op.drop_index("ix_slot_rules_lookup", table_name="slot_capacity_rules")
    op.drop_table("slot_capacity_rules")
    op.drop_index("ix_service_zones_code", table_name="service_zones")
    op.drop_table("service_zones")
