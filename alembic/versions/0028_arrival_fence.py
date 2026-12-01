"""Arrival distance and override note on collection jobs.

Revision ID: 0028_arrival_fence
Revises: 0027_zones_and_slot_rules
"""

from __future__ import annotations

import sqlalchemy as sa

from alembic import op

revision = "0028_arrival_fence"
down_revision = "0027_zones_and_slot_rules"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("collection_jobs", sa.Column("arrival_distance_m", sa.Integer(), nullable=True))
    op.add_column("collection_jobs", sa.Column("arrival_note", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("collection_jobs", "arrival_note")
    op.drop_column("collection_jobs", "arrival_distance_m")
