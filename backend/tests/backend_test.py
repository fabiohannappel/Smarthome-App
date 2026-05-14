"""Backend tests for SmartHome API — Iteration 2.
Covers: auth, no-seed empty state, integrations (Tuya/Tapo/Tile/iCloud),
new device types (tuya/tapo/tile/apple), credential encryption check, isolation.
"""
import os
import uuid
import requests
import pytest
from pymongo import MongoClient

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@smarthome.app"
ADMIN_PASSWORD = "admin123"


def _client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _login(s, email, password):
    r = s.post(f"{API}/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    token = r.json()["token"]
    s.headers["Authorization"] = f"Bearer {token}"
    return r.json()


@pytest.fixture(scope="module")
def admin():
    s = _client()
    _login(s, ADMIN_EMAIL, ADMIN_PASSWORD)
    return s


@pytest.fixture(scope="module")
def user_b():
    s = _client()
    email = f"test_{uuid.uuid4().hex[:8]}@smarthome.app"
    r = s.post(f"{API}/auth/register", json={"email": email, "password": "test1234", "name": "Tester"})
    assert r.status_code == 200, r.text
    token = r.json()["token"]
    s.headers["Authorization"] = f"Bearer {token}"
    s._email = email
    s._user_id = r.json()["id"]
    return s


# ===== Auth =====
class TestAuth:
    def test_login_admin(self):
        s = _client()
        data = _login(s, ADMIN_EMAIL, ADMIN_PASSWORD)
        assert data["email"] == ADMIN_EMAIL
        assert "token" in data

    def test_login_wrong_password(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpass!!"})
        assert r.status_code == 401

    def test_register_new_user_no_seed(self, user_b):
        # new user should have 0 rooms and 0 devices (no auto-seed in iteration 2)
        rooms = user_b.get(f"{API}/rooms").json()
        devices = user_b.get(f"{API}/devices").json()
        assert rooms == [], f"expected 0 rooms, got {len(rooms)}"
        assert devices == [], f"expected 0 devices, got {len(devices)}"


# ===== Admin empty state (DB reset) =====
class TestAdminEmpty:
    def test_admin_summary_empty(self, admin):
        r = admin.get(f"{API}/summary")
        assert r.status_code == 200
        d = r.json()
        assert d["total_devices"] == 0
        assert d["rooms"] == 0
        assert d["scenes"] == 0


# ===== Integrations =====
class TestIntegrations:
    def test_list_empty_for_new_user(self, user_b):
        r = user_b.get(f"{API}/integrations")
        assert r.status_code == 200
        assert r.json() == []

    def test_save_tuya_integration(self, user_b):
        r = user_b.post(f"{API}/integrations/tuya", json={
            "credentials": {"access_id": "fake_id", "access_secret": "fake_secret", "region": "eu"}
        })
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["provider"] == "tuya"
        assert data["status"] == "connected"

    def test_list_does_not_echo_credentials(self, user_b):
        r = user_b.get(f"{API}/integrations")
        assert r.status_code == 200
        items = r.json()
        tuya = next((x for x in items if x["provider"] == "tuya"), None)
        assert tuya is not None
        assert "credentials" not in tuya, "credentials must NOT be echoed in list response"
        assert tuya["status"] == "connected"

    def test_invalid_provider_400(self, user_b):
        r = user_b.post(f"{API}/integrations/foobar", json={"credentials": {"x": "y"}})
        assert r.status_code == 400

    def test_sync_tuya_with_fake_creds(self, user_b):
        # Tuya cloud returns Error on invalid creds → our code raises and returns 502
        # OR returns count=0 success if Tuya returns empty list.
        r = user_b.post(f"{API}/integrations/tuya/sync")
        # Per spec: 200 with count=0 OR 502 with error - both acceptable
        assert r.status_code in (200, 502), r.text
        if r.status_code == 200:
            assert r.json().get("count", 0) == 0

    def test_sync_invalid_provider_400(self, user_b):
        r = user_b.post(f"{API}/integrations/foobar/sync")
        assert r.status_code == 400

    def test_sync_without_creds_400(self, user_b):
        # No tapo creds saved yet
        r = user_b.post(f"{API}/integrations/tapo/sync")
        assert r.status_code == 400

    def test_credentials_encrypted_in_mongo(self, user_b):
        # Read DB directly: credentials field must be a dict of encrypted (non-plaintext) strings
        mongo = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
        db = mongo[os.environ.get("DB_NAME", "test_database")]
        doc = db.integrations.find_one({"user_id": user_b._user_id, "provider": "tuya"})
        assert doc is not None
        creds = doc["credentials"]
        assert isinstance(creds, dict)
        assert "access_id" in creds
        # Should be Fernet-encrypted (starts with gAAAA) — NOT plaintext "fake_id"
        assert creds["access_id"] != "fake_id"
        assert creds["access_id"].startswith("gAAAA"), "credentials not Fernet-encrypted"
        assert creds["access_secret"] != "fake_secret"

    def test_delete_integration(self, user_b):
        r = user_b.delete(f"{API}/integrations/tuya")
        assert r.status_code == 200
        # verify it's gone
        items = user_b.get(f"{API}/integrations").json()
        assert not any(x["provider"] == "tuya" for x in items)


# ===== Device types (iteration 2 new types) =====
class TestNewDeviceTypes:
    @pytest.mark.parametrize("dtype,brand", [
        ("tuya_device", "Tuya"),
        ("tapo_device", "TP-Link Tapo"),
        ("tile_tracker", "Tile"),
        ("apple_device", "Apple"),
    ])
    def test_create_new_device_type(self, admin, dtype, brand):
        r = admin.post(f"{API}/devices", json={"name": f"TEST_{dtype}", "type": dtype, "brand": brand})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["type"] == dtype
        # tile_tracker / apple_device must have location state keys
        if dtype in ("tile_tracker", "apple_device"):
            for k in ("latitude", "longitude", "last_seen", "battery"):
                assert k in d["state"], f"missing {k} in {dtype} state"
        # cleanup
        admin.delete(f"{API}/devices/{d['id']}")

    def test_unknown_type_400(self, admin):
        r = admin.post(f"{API}/devices", json={"name": "X", "type": "unknown_type", "brand": "Y"})
        assert r.status_code == 400


# ===== Rooms CRUD =====
class TestRooms:
    def test_create_and_delete_room(self, admin):
        r = admin.post(f"{API}/rooms", json={"name": "TEST_Room", "icon": "home"})
        assert r.status_code == 200
        rid = r.json()["id"]
        rooms = admin.get(f"{API}/rooms").json()
        assert any(x["id"] == rid for x in rooms)
        d = admin.delete(f"{API}/rooms/{rid}")
        assert d.status_code == 200


# ===== Auth guard =====
class TestAuthGuard:
    def test_no_token_devices(self):
        r = requests.get(f"{API}/devices")
        assert r.status_code == 401

    def test_no_token_integrations(self):
        r = requests.get(f"{API}/integrations")
        assert r.status_code == 401
