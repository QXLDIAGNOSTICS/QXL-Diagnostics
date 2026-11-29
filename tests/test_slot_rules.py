"""Geofence geometry and slot-rule precedence (no database)."""
from __future__ import annotations

import uuid
from datetime import date

from app.models.collect import ServiceZone, SlotCapacityRule
from app.services import slot_rules as sr

# A square around central Bengaluru: (12.90..13.00, 77.55..77.65).
SQUARE = [[12.90, 77.55], [12.90, 77.65], [13.00, 77.65], [13.00, 77.55]]


def test_point_in_polygon_inside_outside_and_edge():
    assert sr.point_in_polygon(12.95, 77.60, SQUARE)
    assert not sr.point_in_polygon(12.85, 77.60, SQUARE)
    assert not sr.point_in_polygon(12.95, 77.70, SQUARE)
    assert sr.point_in_polygon(12.90, 77.60, SQUARE)  # on an edge counts as inside
    assert not sr.point_in_polygon(12.95, 77.60, SQUARE[:2])  # not a polygon


def test_point_in_concave_polygon():
    # An "L": the notch at the top right is outside.
    shape = [[0, 0], [0, 2], [1, 2], [1, 1], [2, 1], [2, 0]]
    assert sr.point_in_polygon(0.5, 1.5, shape)
    assert not sr.point_in_polygon(1.5, 1.5, shape)


def test_radius_geofence():
    zone = ServiceZone(code="r", name="R", center_lat=12.97, center_lng=77.59, radius_km=3)
    assert zone.has_geofence
    assert sr.zone_contains(zone, 12.98, 77.60)  # ~1.5 km away
    assert not sr.zone_contains(zone, 13.05, 77.59)  # ~9 km away
    assert 8.5 < sr.haversine_km(12.97, 77.59, 13.05, 77.59) < 9.5


def _rule(**kw) -> SlotCapacityRule:
    return SlotCapacityRule(id=uuid.uuid4(), scope="home", zone="z", **kw)


def test_rule_precedence():
    monday = date(2026, 11, 30)
    rules = [
        _rule(capacity=10),
        _rule(capacity=8, slot_label="8:00 AM - 10:00 AM"),
        _rule(capacity=6, weekday=0),
        _rule(capacity=5, weekday=0, slot_label="8:00 AM - 10:00 AM"),
        _rule(capacity=0, rule_date=monday),
        _rule(capacity=2, rule_date=monday, slot_label="4:00 PM - 6:00 PM"),
    ]
    tuesday = date(2026, 12, 1)
    assert sr.pick_rule(rules[:1], tuesday, "4:00 PM - 6:00 PM").capacity == 10
    assert sr.pick_rule(rules[:2], tuesday, "8:00 AM - 10:00 AM").capacity == 8
    assert sr.pick_rule(rules[:4], monday, "4:00 PM - 6:00 PM").capacity == 6
    assert sr.pick_rule(rules[:4], monday, "8:00 AM - 10:00 AM").capacity == 5
    assert sr.pick_rule(rules, monday, "8:00 AM - 10:00 AM").capacity == 0  # the date closes it
    assert sr.pick_rule(rules, monday, "4:00 PM - 6:00 PM").capacity == 2
    assert sr.pick_rule(rules, tuesday, "8:00 AM - 10:00 AM").capacity == 8
    assert sr.pick_rule([], tuesday, "8:00 AM - 10:00 AM") is None
