from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

# ============ Setup ============
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = 60 * 24  # 24h for dev comfort
REFRESH_TOKEN_DAYS = 7
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_MINUTES = 15

app = FastAPI(title="SmartHome API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("smarthome")

# ============ Helpers ============
def now_utc() -> datetime:
    return datetime.now(timezone.utc)

def iso(dt: datetime) -> str:
    return dt.isoformat()

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False

def jwt_secret() -> str:
    return os.environ["JWT_SECRET"]

def make_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "exp": now_utc() + timedelta(minutes=ACCESS_TOKEN_MINUTES),
    }
    return jwt.encode(payload, jwt_secret(), algorithm=JWT_ALGORITHM)

def make_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "type": "refresh",
        "exp": now_utc() + timedelta(days=REFRESH_TOKEN_DAYS),
    }
    return jwt.encode(payload, jwt_secret(), algorithm=JWT_ALGORITHM)

def set_auth_cookies(resp: Response, access: str, refresh: str) -> None:
    resp.set_cookie(
        "access_token", access,
        httponly=True, samesite="lax", secure=False,
        max_age=ACCESS_TOKEN_MINUTES * 60, path="/",
    )
    resp.set_cookie(
        "refresh_token", refresh,
        httponly=True, samesite="lax", secure=False,
        max_age=REFRESH_TOKEN_DAYS * 86400, path="/",
    )

def clear_auth_cookies(resp: Response) -> None:
    resp.delete_cookie("access_token", path="/")
    resp.delete_cookie("refresh_token", path="/")

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        header = request.headers.get("Authorization", "")
        if header.startswith("Bearer "):
            token = header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Nicht authentifiziert")
    try:
        payload = jwt.decode(token, jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Ungültiger Token-Typ")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Benutzer nicht gefunden")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token abgelaufen")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Ungültiger Token")

# ============ Models ============
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1, max_length=100)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class RoomIn(BaseModel):
    name: str
    icon: str = "home"

class DeviceIn(BaseModel):
    name: str
    type: str  # light, thermostat, camera, lock, sensor, tv, speaker
    brand: str
    room_id: Optional[str] = None
    ip_address: Optional[str] = ""
    credentials: Optional[str] = ""  # api key / token (encrypted in prod)

class DeviceStateUpdate(BaseModel):
    state: Dict[str, Any]

class SceneAction(BaseModel):
    device_id: str
    state: Dict[str, Any]

class SceneIn(BaseModel):
    name: str
    icon: str = "sparkles"
    actions: List[SceneAction] = []

# ============ Default device state by type ============
def default_state_for(device_type: str) -> Dict[str, Any]:
    presets = {
        "light":      {"power": False, "brightness": 80, "color": "#FBBF24"},
        "thermostat": {"power": True, "target_temp": 21, "current_temp": 20, "mode": "heat"},
        "camera":     {"power": True, "recording": False, "motion_detected": False},
        "lock":       {"locked": True, "battery": 92},
        "sensor":     {"value": 22, "unit": "°C", "online": True},
        "tv":         {"power": False, "volume": 30, "channel": 1, "source": "HDMI 1"},
        "speaker":    {"power": False, "volume": 25, "track": "—"},
    }
    return presets.get(device_type, {"power": False})

# ============ Auth Endpoints ============
@api.post("/auth/register")
async def register(payload: RegisterIn, response: Response):
    email = payload.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="E-Mail ist bereits registriert")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "email": email,
        "name": payload.name.strip(),
        "password_hash": hash_password(payload.password),
        "role": "user",
        "created_at": iso(now_utc()),
    }
    await db.users.insert_one(doc)
    await seed_user_data(user_id)
    access = make_access_token(user_id, email)
    refresh = make_refresh_token(user_id)
    set_auth_cookies(response, access, refresh)
    return {"id": user_id, "email": email, "name": doc["name"], "role": "user", "token": access}

@api.post("/auth/login")
async def login(payload: LoginIn, request: Request, response: Response):
    email = payload.email.lower().strip()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"

    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("locked_until"):
        locked_until = datetime.fromisoformat(attempt["locked_until"])
        if locked_until > now_utc():
            mins = max(1, int((locked_until - now_utc()).total_seconds() // 60))
            raise HTTPException(status_code=429, detail=f"Zu viele Fehlversuche. Bitte warte {mins} Min.")

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        count = (attempt or {}).get("count", 0) + 1
        update: Dict[str, Any] = {"identifier": identifier, "count": count, "last_at": iso(now_utc())}
        if count >= MAX_FAILED_ATTEMPTS:
            update["locked_until"] = iso(now_utc() + timedelta(minutes=LOCKOUT_MINUTES))
        await db.login_attempts.update_one({"identifier": identifier}, {"$set": update}, upsert=True)
        raise HTTPException(status_code=401, detail="E-Mail oder Passwort ist falsch")

    await db.login_attempts.delete_one({"identifier": identifier})
    access = make_access_token(user["id"], user["email"])
    refresh = make_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    return {"id": user["id"], "email": user["email"], "name": user.get("name", ""), "role": user.get("role", "user"), "token": access}

@api.post("/auth/logout")
async def logout(response: Response, user: dict = Depends(get_current_user)):
    clear_auth_cookies(response)
    return {"ok": True}

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user

@api.post("/auth/refresh")
async def refresh(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="Kein Refresh-Token")
    try:
        payload = jwt.decode(token, jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Ungültiger Token-Typ")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Refresh-Token ungültig")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Benutzer nicht gefunden")
    access = make_access_token(user["id"], user["email"])
    response.set_cookie("access_token", access, httponly=True, samesite="lax",
                        secure=False, max_age=ACCESS_TOKEN_MINUTES * 60, path="/")
    return {"token": access}

# ============ Seed default data for new user ============
async def seed_user_data(user_id: str) -> None:
    rooms = [
        {"id": str(uuid.uuid4()), "user_id": user_id, "name": "Wohnzimmer", "icon": "sofa"},
        {"id": str(uuid.uuid4()), "user_id": user_id, "name": "Küche", "icon": "utensils"},
        {"id": str(uuid.uuid4()), "user_id": user_id, "name": "Schlafzimmer", "icon": "bed"},
        {"id": str(uuid.uuid4()), "user_id": user_id, "name": "Bad", "icon": "bath"},
    ]
    await db.rooms.insert_many(rooms)
    living = rooms[0]["id"]
    kitchen = rooms[1]["id"]
    bedroom = rooms[2]["id"]
    samples = [
        {"name": "Deckenlampe", "type": "light", "brand": "Philips Hue", "room_id": living},
        {"name": "Smart TV", "type": "tv", "brand": "Samsung", "room_id": living},
        {"name": "Thermostat", "type": "thermostat", "brand": "Tado", "room_id": living},
        {"name": "Sonos One", "type": "speaker", "brand": "Sonos", "room_id": kitchen},
        {"name": "Türschloss", "type": "lock", "brand": "Nuki", "room_id": None},
        {"name": "Kamera Eingang", "type": "camera", "brand": "Eufy", "room_id": None},
        {"name": "Schlafzimmerlampe", "type": "light", "brand": "IKEA Tradfri", "room_id": bedroom},
        {"name": "Temperatur Sensor", "type": "sensor", "brand": "Aqara", "room_id": bedroom},
    ]
    devices = []
    for s in samples:
        devices.append({
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "name": s["name"],
            "type": s["type"],
            "brand": s["brand"],
            "room_id": s["room_id"],
            "ip_address": "",
            "credentials": "",
            "is_online": True,
            "state": default_state_for(s["type"]),
            "created_at": iso(now_utc()),
        })
    await db.devices.insert_many(devices)

# ============ Rooms ============
@api.get("/rooms")
async def list_rooms(user: dict = Depends(get_current_user)):
    rooms = await db.rooms.find({"user_id": user["id"]}, {"_id": 0}).to_list(500)
    # attach device count
    for r in rooms:
        r["device_count"] = await db.devices.count_documents({"user_id": user["id"], "room_id": r["id"]})
    return rooms

@api.post("/rooms")
async def create_room(payload: RoomIn, user: dict = Depends(get_current_user)):
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "name": payload.name.strip(),
        "icon": payload.icon,
    }
    await db.rooms.insert_one(doc)
    doc.pop("_id", None)
    doc["device_count"] = 0
    return doc

@api.delete("/rooms/{room_id}")
async def delete_room(room_id: str, user: dict = Depends(get_current_user)):
    res = await db.rooms.delete_one({"id": room_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Raum nicht gefunden")
    await db.devices.update_many({"user_id": user["id"], "room_id": room_id}, {"$set": {"room_id": None}})
    return {"ok": True}

# ============ Devices ============
@api.get("/devices")
async def list_devices(user: dict = Depends(get_current_user)):
    return await db.devices.find({"user_id": user["id"]}, {"_id": 0}).to_list(2000)

@api.post("/devices")
async def add_device(payload: DeviceIn, user: dict = Depends(get_current_user)):
    if payload.type not in ("light", "thermostat", "camera", "lock", "sensor", "tv", "speaker"):
        raise HTTPException(status_code=400, detail="Ungültiger Gerätetyp")
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "name": payload.name.strip(),
        "type": payload.type,
        "brand": payload.brand.strip(),
        "room_id": payload.room_id,
        "ip_address": (payload.ip_address or "").strip(),
        "credentials": (payload.credentials or "").strip(),
        "is_online": True,
        "state": default_state_for(payload.type),
        "created_at": iso(now_utc()),
    }
    await db.devices.insert_one(doc)
    doc.pop("_id", None)
    await log_activity(user["id"], f"Gerät hinzugefügt: {doc['name']}", "device_added", doc["id"])
    return doc

@api.patch("/devices/{device_id}")
async def update_device_state(device_id: str, payload: DeviceStateUpdate, user: dict = Depends(get_current_user)):
    device = await db.devices.find_one({"id": device_id, "user_id": user["id"]}, {"_id": 0})
    if not device:
        raise HTTPException(status_code=404, detail="Gerät nicht gefunden")
    new_state = {**device.get("state", {}), **payload.state}
    await db.devices.update_one({"id": device_id, "user_id": user["id"]}, {"$set": {"state": new_state}})
    device["state"] = new_state
    summary = ", ".join(f"{k}={v}" for k, v in payload.state.items())
    await log_activity(user["id"], f"{device['name']}: {summary}", "device_update", device_id)
    return device

@api.delete("/devices/{device_id}")
async def delete_device(device_id: str, user: dict = Depends(get_current_user)):
    res = await db.devices.delete_one({"id": device_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Gerät nicht gefunden")
    return {"ok": True}

# ============ Scenes ============
@api.get("/scenes")
async def list_scenes(user: dict = Depends(get_current_user)):
    return await db.scenes.find({"user_id": user["id"]}, {"_id": 0}).to_list(500)

@api.post("/scenes")
async def create_scene(payload: SceneIn, user: dict = Depends(get_current_user)):
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "name": payload.name.strip(),
        "icon": payload.icon,
        "actions": [a.model_dump() for a in payload.actions],
        "created_at": iso(now_utc()),
    }
    await db.scenes.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.delete("/scenes/{scene_id}")
async def delete_scene(scene_id: str, user: dict = Depends(get_current_user)):
    res = await db.scenes.delete_one({"id": scene_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Szene nicht gefunden")
    return {"ok": True}

@api.post("/scenes/{scene_id}/activate")
async def activate_scene(scene_id: str, user: dict = Depends(get_current_user)):
    scene = await db.scenes.find_one({"id": scene_id, "user_id": user["id"]}, {"_id": 0})
    if not scene:
        raise HTTPException(status_code=404, detail="Szene nicht gefunden")
    affected = 0
    for action in scene.get("actions", []):
        device = await db.devices.find_one({"id": action["device_id"], "user_id": user["id"]}, {"_id": 0})
        if not device:
            continue
        new_state = {**device.get("state", {}), **action.get("state", {})}
        await db.devices.update_one({"id": action["device_id"]}, {"$set": {"state": new_state}})
        affected += 1
    await log_activity(user["id"], f"Szene aktiviert: {scene['name']} ({affected} Geräte)", "scene_activated", scene_id)
    return {"ok": True, "affected": affected}

# ============ Activity Log ============
async def log_activity(user_id: str, message: str, kind: str, ref_id: Optional[str] = None) -> None:
    await db.activity_log.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "message": message,
        "kind": kind,
        "ref_id": ref_id,
        "created_at": iso(now_utc()),
    })

@api.get("/activity")
async def get_activity(user: dict = Depends(get_current_user)):
    items = await db.activity_log.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return items

# ============ Dashboard summary ============
@api.get("/summary")
async def summary(user: dict = Depends(get_current_user)):
    total = await db.devices.count_documents({"user_id": user["id"]})
    online = await db.devices.count_documents({"user_id": user["id"], "is_online": True})
    rooms = await db.rooms.count_documents({"user_id": user["id"]})
    scenes = await db.scenes.count_documents({"user_id": user["id"]})
    # active lights
    devices = await db.devices.find({"user_id": user["id"]}, {"_id": 0, "type": 1, "state": 1}).to_list(1000)
    lights_on = sum(1 for d in devices if d.get("type") == "light" and d.get("state", {}).get("power"))
    return {
        "total_devices": total,
        "online_devices": online,
        "rooms": rooms,
        "scenes": scenes,
        "lights_on": lights_on,
    }

# ============ Health ============
@api.get("/")
async def root():
    return {"status": "ok", "service": "smarthome-api"}

# ============ Startup ============
@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.rooms.create_index("user_id")
    await db.devices.create_index("user_id")
    await db.scenes.create_index("user_id")
    await db.activity_log.create_index("user_id")
    await db.login_attempts.create_index("identifier")

    admin_email = os.environ.get("ADMIN_EMAIL", "admin@smarthome.app").lower()
    admin_pwd = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        admin_id = str(uuid.uuid4())
        await db.users.insert_one({
            "id": admin_id,
            "email": admin_email,
            "name": "Admin",
            "password_hash": hash_password(admin_pwd),
            "role": "admin",
            "created_at": iso(now_utc()),
        })
        await seed_user_data(admin_id)
        logger.info("Admin user seeded with sample data")
    elif not verify_password(admin_pwd, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_pwd)}})
        logger.info("Admin password updated")

@app.on_event("shutdown")
async def on_shutdown():
    client.close()

# ============ CORS ============
app.include_router(api)

frontend_url = os.environ.get("FRONTEND_URL", "")
origins = [o for o in (os.environ.get("CORS_ORIGINS", "*").split(",")) if o]
if frontend_url and frontend_url not in origins:
    origins.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins if origins != ["*"] else ["*"],
    allow_credentials=True if origins != ["*"] else False,
    allow_methods=["*"],
    allow_headers=["*"],
)
