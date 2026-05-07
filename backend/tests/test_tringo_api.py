"""Tringo API smoke + flow tests against public preview URL."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://tringo-launch.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def auth():
    phone = f"+1555{uuid.uuid4().int % 10000000:07d}"
    r = requests.post(f"{API}/auth/request-otp", json={"phone": phone}, timeout=15)
    assert r.status_code == 200, r.text
    assert r.json().get("dev_otp") == "123456"

    r = requests.post(f"{API}/auth/verify-otp", json={"phone": phone, "otp": "123456"}, timeout=15)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data and "user" in data
    token = data["token"]
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

    r = requests.post(f"{API}/auth/onboarding", json={"name": "TEST_User", "role": "Owner"}, headers=headers, timeout=15)
    assert r.status_code == 200, r.text
    user = r.json()["user"]
    assert user["name"] == "TEST_User" and user["role"] == "Owner" and user["onboarded"] is True
    return {"token": token, "headers": headers, "user": user, "phone": phone}


# --- Auth ---
def test_invalid_otp():
    r = requests.post(f"{API}/auth/verify-otp", json={"phone": "+15550000000", "otp": "000000"}, timeout=15)
    assert r.status_code == 400


def test_me(auth):
    r = requests.get(f"{API}/auth/me", headers=auth["headers"], timeout=15)
    assert r.status_code == 200
    assert r.json()["user"]["id"] == auth["user"]["id"]


def test_me_no_token():
    r = requests.get(f"{API}/auth/me", timeout=15)
    assert r.status_code == 401


# --- Dashboard ---
def test_dashboard(auth):
    r = requests.get(f"{API}/dashboard", headers=auth["headers"], timeout=15)
    assert r.status_code == 200
    d = r.json()
    assert "stats" in d and "announcements" in d
    assert {"open_complaints", "pending_dues", "upcoming_bookings"} <= set(d["stats"].keys())
    assert isinstance(d["announcements"], list) and len(d["announcements"]) >= 3


# --- Complaints ---
def test_complaint_full_flow(auth):
    payload = {"issue_type": "Plumbing", "title": "Leaky tap", "description": "Kitchen tap leaking", "priority": "High"}
    r = requests.post(f"{API}/complaints", json=payload, headers=auth["headers"], timeout=15)
    assert r.status_code == 200
    c = r.json()
    cid = c["id"]
    assert c["status"] == "Submitted" and c["priority"] == "High"

    # GET to verify persist
    r = requests.get(f"{API}/complaints/{cid}", headers=auth["headers"], timeout=15)
    assert r.status_code == 200 and r.json()["id"] == cid

    # message
    r = requests.post(f"{API}/complaints/{cid}/messages", json={"message": "Any update?"}, headers=auth["headers"], timeout=15)
    assert r.status_code == 200
    assert len(r.json()["messages"]) == 2  # user + auto support

    # advance through full flow
    expected = ["Assigned", "In Progress", "Resolved", "Resolved"]
    for exp in expected:
        r = requests.post(f"{API}/complaints/{cid}/advance", headers=auth["headers"], timeout=15)
        assert r.status_code == 200
        assert r.json()["status"] == exp

    r = requests.get(f"{API}/complaints", headers=auth["headers"], timeout=15)
    assert r.status_code == 200 and any(x["id"] == cid for x in r.json())


# --- Amenities + Bookings ---
def test_amenities_and_booking(auth):
    r = requests.get(f"{API}/amenities", timeout=15)
    assert r.status_code == 200
    body = r.json()
    assert len(body["amenities"]) >= 5 and len(body["slots"]) >= 1

    r = requests.post(f"{API}/bookings", json={"facility": "gym", "date": "2026-12-31", "slot": "10:00-11:00"},
                      headers=auth["headers"], timeout=15)
    assert r.status_code == 200
    b = r.json()
    assert b["status"] == "Confirmed"

    r = requests.get(f"{API}/bookings", headers=auth["headers"], timeout=15)
    assert r.status_code == 200 and any(x["id"] == b["id"] for x in r.json())


# --- Visitors ---
def test_visitor(auth):
    r = requests.post(f"{API}/visitors", json={"name": "TEST_Guest", "purpose": "guest", "valid_until": "2026-12-31"},
                      headers=auth["headers"], timeout=15)
    assert r.status_code == 200
    v = r.json()
    assert v["qr_payload"].startswith("TRINGO|") and len(v["code"]) == 8


# --- Payments ---
def test_payments_seed_and_pay(auth):
    r = requests.post(f"{API}/seed-demo-payments", headers=auth["headers"], timeout=15)
    assert r.status_code == 200

    r = requests.get(f"{API}/payments", headers=auth["headers"], timeout=15)
    assert r.status_code == 200
    items = r.json()
    pendings = [x for x in items if x["status"] == "pending"]
    paids = [x for x in items if x["status"] == "paid"]
    assert len(pendings) == 2 and len(paids) == 1

    pid = pendings[0]["id"]
    r = requests.post(f"{API}/payments/{pid}/pay", headers=auth["headers"], timeout=15)
    assert r.status_code == 200

    r = requests.get(f"{API}/payments", headers=auth["headers"], timeout=15)
    paid_ids = {x["id"] for x in r.json() if x["status"] == "paid"}
    assert pid in paid_ids


# --- Posts (community) ---
def test_post_like_comment_vote(auth):
    r = requests.post(f"{API}/posts",
                      json={"content": "TEST community post", "poll_options": ["A", "B"]},
                      headers=auth["headers"], timeout=15)
    assert r.status_code == 200
    p = r.json()
    pid = p["id"]
    assert p["poll"] is not None and len(p["poll"]["options"]) == 2

    r = requests.post(f"{API}/posts/{pid}/like", headers=auth["headers"], timeout=15)
    assert r.status_code == 200 and len(r.json()["likes"]) == 1

    r = requests.post(f"{API}/posts/{pid}/comment", json={"content": "nice"}, headers=auth["headers"], timeout=15)
    assert r.status_code == 200 and len(r.json()["comments"]) == 1

    r = requests.post(f"{API}/posts/{pid}/vote", json={"option_index": 0}, headers=auth["headers"], timeout=15)
    assert r.status_code == 200 and r.json()["poll"]["options"][0]["votes"] == 1

    # already voted
    r = requests.post(f"{API}/posts/{pid}/vote", json={"option_index": 1}, headers=auth["headers"], timeout=15)
    assert r.status_code == 400


# --- Marketplace ---
def test_listings(auth):
    r = requests.post(f"{API}/listings",
                      json={"title": "TEST_Bike", "price": 99.0, "description": "good", "category": "buy_sell"},
                      headers=auth["headers"], timeout=15)
    assert r.status_code == 200
    lid = r.json()["id"]
    r = requests.get(f"{API}/listings", headers=auth["headers"], timeout=15)
    assert r.status_code == 200 and any(x["id"] == lid for x in r.json())


# --- Ask Tringo ---
def test_ask(auth):
    r = requests.post(f"{API}/ask", json={"question": "How do I raise a complaint?"},
                      headers=auth["headers"], timeout=15)
    assert r.status_code == 200
    assert "complaint" in r.json()["answer"].lower()


# --- Profile update ---
def test_profile_update(auth):
    r = requests.patch(f"{API}/auth/profile", json={"phone_visible": False, "email": "t@e.com"},
                       headers=auth["headers"], timeout=15)
    assert r.status_code == 200
    u = r.json()["user"]
    assert u["phone_visible"] is False and u["email"] == "t@e.com"
