"""Payment rules that need no database."""

from __future__ import annotations

import hashlib
import hmac

import httpx
import pytest


def test_signatures_are_refused_without_a_secret(monkeypatch):
    from app.core.config import settings
    from app.services import payment_service

    # With an empty key anyone could compute the HMAC, so never accept it.
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "")
    forged = hmac.new(b"", b"order_1|pay_1", hashlib.sha256).hexdigest()
    assert not payment_service.verify_payment_signature(
        order_id="order_1", payment_id="pay_1", signature=forged
    )
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "s3cret")
    good = hmac.new(b"s3cret", b"order_1|pay_1", hashlib.sha256).hexdigest()
    assert payment_service.verify_payment_signature(
        order_id="order_1", payment_id="pay_1", signature=good
    )
    assert not payment_service.verify_payment_signature(
        order_id="order_2", payment_id="pay_1", signature=good
    )


async def test_razorpay_outage_is_a_clear_error_not_a_crash(monkeypatch):
    from app.core.config import settings
    from app.services import payment_service

    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "rzp_test_x")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "s3cret")

    async def down(*args, **kwargs):  # noqa: ANN002, ANN003
        raise httpx.ConnectError("unreachable")

    monkeypatch.setattr(httpx.AsyncClient, "post", down)
    with pytest.raises(payment_service.PaymentProviderUnavailableError) as err:
        await payment_service._create_razorpay_order({"amount": 100, "currency": "INR"})
    assert err.value.status_code == 503
    # A capture that can't reach Razorpay is reported as "not captured".
    assert (
        await payment_service._capture_payment({"id": "pay_1"}, amount=100, currency="INR") is None
    )
