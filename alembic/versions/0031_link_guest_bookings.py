"""Give patient accounts the bookings made on the website with their phone
number before they signed in, and those bookings' home visits, so they show
in the app with their visit code. From now on this happens at booking time
and at sign-in (``collect.website.claim_guest_bookings``); this catches up
the bookings made before that. Referral orders are left alone.

Revision ID: 0031_link_guest_bookings
Revises: 0030_referral_labs
"""

from __future__ import annotations

from alembic import op

revision = "0031_link_guest_bookings"
down_revision = "0030_referral_labs"
branch_labels = None
depends_on = None

_SAME_PHONE = (
    "u.role = 'patient' AND u.is_active "
    "AND length(regexp_replace({col}, '\\D', '', 'g')) >= 10 "
    "AND u.phone = '+91' || right(regexp_replace({col}, '\\D', '', 'g'), 10)"
)


def upgrade() -> None:
    op.execute(
        "UPDATE home_visits v SET account_id = u.id FROM users u "
        "WHERE v.account_id IS NULL AND v.source = 'website' AND "
        + _SAME_PHONE.format(col="v.patient_phone")
    )
    op.execute(
        "UPDATE bookings b SET user_id = u.id FROM users u "
        "WHERE b.user_id IS NULL "
        "AND (b.visit_id IS NULL OR b.visit_id IN (SELECT id FROM home_visits WHERE source = 'website')) AND "
        + _SAME_PHONE.format(col="b.patient_phone")
    )


def downgrade() -> None:
    # Which links were made here isn't recorded; leaving them is harmless.
    pass
