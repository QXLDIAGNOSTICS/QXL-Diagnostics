"""Close the public schema to Supabase's Data API: row-level security on
every table (no policies) and no grants for the ``anon`` and
``authenticated`` roles. The backend owns the tables and bypasses RLS, so
it is unaffected. See app/db/lockdown.py.

Revision ID: 0032_lock_public_schema
Revises: 0031_link_guest_bookings
"""

from __future__ import annotations

from alembic import op
from app.db.lockdown import CLOSE_DEFAULT_GRANTS, LOCK_PUBLIC_SCHEMA

revision = "0032_lock_public_schema"
down_revision = "0031_link_guest_bookings"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(LOCK_PUBLIC_SCHEMA)
    op.execute(CLOSE_DEFAULT_GRANTS)


def downgrade() -> None:
    # Deliberately not reopened: that would expose every table again.
    pass
