"""Razorpay webhook event ids, for exactly-once webhook processing.

Revision ID: 0029_razorpay_webhook_events
Revises: 0028_arrival_fence
"""

from __future__ import annotations

import sqlalchemy as sa

from alembic import op

revision = "0029_razorpay_webhook_events"
down_revision = "0028_arrival_fence"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "razorpay_webhook_events",
        sa.Column("event_id", sa.String(64), primary_key=True),
        sa.Column("event", sa.String(64), nullable=False),
        sa.Column(
            "received_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_table("razorpay_webhook_events")
