"""Backend tests for SmartHome API.
Covers: auth, rooms, devices, scenes, activity, summary, isolation.
"""
import os
import uuid
import requests
import pytest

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
    return s


# ===== Auth =====
class TestAuth:
    def test_login_success(self):
        s = _client()
        data = _login(s, ADMIN_EMAIL, ADMIN_PASSWORD)
        assert data["email"] == ADMIN_EMAIL
        assert "token" in data and len(data["token"]) > 10
        assert data["role"] in ("admin", "user")

    def test_login_wrong_password(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpass!!"})
        assert r.status_code == 401

    def test_me(self, admin):
        r = admin.get(f"{API}/auth/me")
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL

    def test_logout(self, admin):
        # logout in a temp session to not pollute admin
        s = _client()
        _login(s, ADMIN_EMAIL, ADMIN_PASSWORD)
        r = s.post(f"{API}/auth/logout")
        assert r.status_code == 200

    def test_register_user(self, user_b):
        r = user_b.get(f"{API}/auth/me")
        assert r.status_code == 200
        assert r.json()["email"] == user_b._email


# ===== Summary / Rooms / Devices seeded =====
class TestSeed:
    def test_summary_admin(self, admin):
        r = admin.get(f"{API}/summary")
        assert r.status_code == 200
        d = r.json()
        for k in ("total_devices", "online_devices", "rooms", "scenes", "lights_on"):
            assert k in d

    def test_rooms_seeded(self, user_b):
        r = user_b.get(f"{API}/rooms")
        assert r.status_code == 200
        assert len(r.json()) == 4

    def test_devices_seeded(self, user_b):
        r = user_b.get(f"{API}/devices")
        assert r.status_code == 200
        assert len(r.json()) == 8


# ===== Rooms CRUD =====
class TestRooms:
    def test_create_and_delete_room(self, admin):
        r = admin.post(f"{API}/rooms", json={"name": "TEST_Room", "icon": "home"})
        assert r.status_code == 200
        rid = r.json()["id"]
        # verify in list
        rooms = admin.get(f"{API}/rooms").json()
        assert any(x["id"] == rid for x in rooms)
        # delete
        d = admin.delete(f"{API}/rooms/{rid}")
        assert d.status_code == 200
        rooms = admin.get(f"{API}/rooms").json()
        assert not any(x["id"] == rid for x in rooms)


# ===== Devices CRUD =====
class TestDevices:
    def test_invalid_device_type(self, admin):
        r = admin.post(f"{API}/devices", json={"name": "X", "type": "fridge", "brand": "Y"})
        assert r.status_code == 400

    def test_device_lifecycle(self, admin):
        r = admin.post(f"{API}/devices", json={"name": "TEST_Light", "type": "light", "brand": "TestBrand"})
        assert r.status_code == 200
        dev = r.json()
        did = dev["id"]
        assert dev["state"]["power"] is False
        # patch power on + brightness
        p = admin.patch(f"{API}/devices/{did}", json={"state": {"power": True, "brightness": 50}})
        assert p.status_code == 200
        assert p.json()["state"]["power"] is True
        assert p.json()["state"]["brightness"] == 50
        # GET persistence
        all_d = admin.get(f"{API}/devices").json()
        match = [x for x in all_d if x["id"] == did][0]
        assert match["state"]["power"] is True
        # delete
        dl = admin.delete(f"{API}/devices/{did}")
        assert dl.status_code == 200


# ===== Scenes =====
class TestScenes:
    def test_scene_lifecycle(self, admin):
        # need a device
        devs = admin.get(f"{API}/devices").json()
        light = next(x for x in devs if x["type"] == "light")
        # ensure off
        admin.patch(f"{API}/devices/{light['id']}", json={"state": {"power": False}})
        # create
        r = admin.post(f"{API}/scenes", json={
            "name": "TEST_Scene", "icon": "sparkles",
            "actions": [{"device_id": light["id"], "state": {"power": True, "brightness": 90}}],
        })
        assert r.status_code == 200
        sid = r.json()["id"]
        # activate
        a = admin.post(f"{API}/scenes/{sid}/activate")
        assert a.status_code == 200
        assert a.json()["affected"] == 1
        # verify device state
        devs2 = admin.get(f"{API}/devices").json()
        light2 = next(x for x in devs2 if x["id"] == light["id"])
        assert light2["state"]["power"] is True
        assert light2["state"]["brightness"] == 90
        # delete
        d = admin.delete(f"{API}/scenes/{sid}")
        assert d.status_code == 200


# ===== Activity =====
class TestActivity:
    def test_activity_has_entries(self, admin):
        r = admin.get(f"{API}/activity")
        assert r.status_code == 200
        assert isinstance(r.json(), list)
        assert len(r.json()) > 0


# ===== Isolation =====
class TestIsolation:
    def test_user_b_cannot_see_admin_devices(self, admin, user_b):
        admin_devs = admin.get(f"{API}/devices").json()
        user_b_devs = user_b.get(f"{API}/devices").json()
        admin_ids = {d["id"] for d in admin_devs}
        for d in user_b_devs:
            assert d["id"] not in admin_ids

    def test_user_b_cannot_patch_admin_device(self, admin, user_b):
        admin_devs = admin.get(f"{API}/devices").json()
        if not admin_devs:
            pytest.skip("no admin devices")
        target = admin_devs[0]["id"]
        r = user_b.patch(f"{API}/devices/{target}", json={"state": {"power": True}})
        assert r.status_code == 404


# ===== Auth fallback (no token) =====
class TestAuthGuard:
    def test_no_token(self):
        r = requests.get(f"{API}/devices")
        assert r.status_code == 401
