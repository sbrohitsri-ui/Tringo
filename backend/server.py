from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import jwt
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Literal
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

JWT_SECRET = os.environ.get("JWT_SECRET", "tringo-dev-secret-key")
JWT_ALG = "HS256"
MOCK_OTP = "123456"

# Phone-specific OTP overrides (digits-only key match).
PHONE_OTP_OVERRIDES = {
    "7893744143": "666666",
    "7678077361": "666666",
}


def _digits(s: str) -> str:
    return "".join(ch for ch in s if ch.isdigit())


def _expected_otp(phone: str) -> str:
    return PHONE_OTP_OVERRIDES.get(_digits(phone), MOCK_OTP)

app = FastAPI(title="Tringo API")
api_router = APIRouter(prefix="/api")


# ---------------- Helpers ----------------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def make_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=30)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


async def current_user(authorization: Optional[str] = Header(None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Missing token")
    token = authorization.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user


# ---------------- Models ----------------
class PhoneIn(BaseModel):
    phone: str


class OtpIn(BaseModel):
    phone: str
    otp: str


class OnboardingIn(BaseModel):
    name: str
    role: Literal["Owner", "Tenant", "Family"]


class ComplaintIn(BaseModel):
    issue_type: str
    title: str
    description: str
    priority: Literal["Low", "Medium", "High", "Urgent"]
    photo_base64: Optional[str] = None


class BookingIn(BaseModel):
    facility: str
    date: str  # YYYY-MM-DD
    slot: str  # e.g. "10:00-11:00"


class VisitorIn(BaseModel):
    name: str
    purpose: str  # guest / delivery
    valid_until: str


class PostIn(BaseModel):
    content: str
    image_base64: Optional[str] = None
    poll_options: Optional[List[str]] = None


class CommentIn(BaseModel):
    content: str


class ListingIn(BaseModel):
    title: str
    price: float
    description: str
    category: str  # buy_sell / services
    image_base64: Optional[str] = None


class ChatIn(BaseModel):
    message: str


class AskTringoIn(BaseModel):
    question: str


# ---------------- Auth ----------------
@api_router.post("/auth/request-otp")
async def request_otp(payload: PhoneIn):
    otp = _expected_otp(payload.phone)
    return {"ok": True, "message": f"OTP sent to {payload.phone}", "dev_otp": otp}


@api_router.post("/auth/verify-otp")
async def verify_otp(payload: OtpIn):
    if payload.otp != _expected_otp(payload.phone):
        raise HTTPException(400, "Invalid OTP")

    user = await db.users.find_one({"phone": payload.phone}, {"_id": 0})
    is_new = False
    if not user:
        # auto-assign first building + a unit
        building = await db.buildings.find_one({}, {"_id": 0})
        unit = await db.units.find_one({"building_id": building["id"]}, {"_id": 0}) if building else None
        user = {
            "id": str(uuid.uuid4()),
            "phone": payload.phone,
            "name": "",
            "role": "",
            "email": "",
            "phone_visible": True,
            "building_id": building["id"] if building else None,
            "building_name": building["name"] if building else None,
            "unit_id": unit["id"] if unit else None,
            "flat_number": unit["flat_number"] if unit else None,
            "family_members": [],
            "vehicles": [],
            "lease_start": None,
            "lease_end": None,
            "documents": [],
            "onboarded": False,
            "created_at": now_iso(),
        }
        await db.users.insert_one(user.copy())
        is_new = True

    token = make_token(user["id"])
    user.pop("_id", None)
    return {"token": token, "user": user, "is_new": is_new}


@api_router.post("/auth/onboarding")
async def onboarding(payload: OnboardingIn, user: dict = Depends(current_user)):
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"name": payload.name, "role": payload.role, "onboarded": True}},
    )
    user = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    return {"user": user}


@api_router.get("/auth/me")
async def me(user: dict = Depends(current_user)):
    return {"user": user}


@api_router.patch("/auth/profile")
async def update_profile(payload: dict, user: dict = Depends(current_user)):
    allowed = {"name", "email", "phone_visible", "family_members", "vehicles",
               "lease_start", "lease_end", "documents"}
    update = {k: v for k, v in payload.items() if k in allowed}
    if update:
        await db.users.update_one({"id": user["id"]}, {"$set": update})
    user = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    return {"user": user}


# ---------------- Home / Dashboard ----------------
@api_router.get("/dashboard")
async def dashboard(user: dict = Depends(current_user)):
    bid = user.get("building_id")
    open_complaints = await db.complaints.count_documents(
        {"user_id": user["id"], "status": {"$ne": "Resolved"}}
    )
    pending_dues = await db.payments.count_documents(
        {"user_id": user["id"], "status": "pending"}
    )
    upcoming_bookings = await db.bookings.count_documents(
        {"user_id": user["id"], "date": {"$gte": datetime.now(timezone.utc).strftime("%Y-%m-%d")}}
    )
    announcements = await db.announcements.find({"building_id": bid}, {"_id": 0}).sort("created_at", -1).to_list(10)
    return {
        "stats": {
            "open_complaints": open_complaints,
            "pending_dues": pending_dues,
            "upcoming_bookings": upcoming_bookings,
        },
        "announcements": announcements,
    }


# ---------------- Complaints ----------------
@api_router.post("/complaints")
async def create_complaint(payload: ComplaintIn, user: dict = Depends(current_user)):
    sla_hours = {"Low": 72, "Medium": 48, "High": 24, "Urgent": 4}[payload.priority]
    item = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "user_name": user.get("name", ""),
        "flat_number": user.get("flat_number"),
        "building_id": user.get("building_id"),
        "issue_type": payload.issue_type,
        "title": payload.title,
        "description": payload.description,
        "priority": payload.priority,
        "photo_base64": payload.photo_base64,
        "status": "Submitted",
        "sla_due": (datetime.now(timezone.utc) + timedelta(hours=sla_hours)).isoformat(),
        "timeline": [{"status": "Submitted", "at": now_iso(), "note": "Complaint received"}],
        "messages": [],
        "created_at": now_iso(),
    }
    await db.complaints.insert_one(item.copy())
    item.pop("_id", None)
    return item


@api_router.get("/complaints")
async def list_complaints(status: Optional[str] = None, user: dict = Depends(current_user)):
    q = {"user_id": user["id"]}
    if status and status != "all":
        q["status"] = status
    items = await db.complaints.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items


@api_router.get("/complaints/{cid}")
async def get_complaint(cid: str, user: dict = Depends(current_user)):
    item = await db.complaints.find_one({"id": cid, "user_id": user["id"]}, {"_id": 0})
    if not item:
        raise HTTPException(404, "Not found")
    return item


@api_router.post("/complaints/{cid}/messages")
async def add_message(cid: str, payload: ChatIn, user: dict = Depends(current_user)):
    msg = {
        "id": str(uuid.uuid4()),
        "from": "user",
        "name": user.get("name", "You"),
        "content": payload.message,
        "at": now_iso(),
    }
    await db.complaints.update_one(
        {"id": cid, "user_id": user["id"]}, {"$push": {"messages": msg}}
    )
    # Auto-reply from "support"
    auto = {
        "id": str(uuid.uuid4()),
        "from": "support",
        "name": "Tringo Support",
        "content": "Thanks! We've notified the maintenance team and will update you shortly.",
        "at": now_iso(),
    }
    await db.complaints.update_one(
        {"id": cid, "user_id": user["id"]}, {"$push": {"messages": auto}}
    )
    item = await db.complaints.find_one({"id": cid, "user_id": user["id"]}, {"_id": 0})
    return item


@api_router.post("/complaints/{cid}/advance")
async def advance_status(cid: str, user: dict = Depends(current_user)):
    """Demo helper to move ticket to next stage."""
    flow = ["Submitted", "Assigned", "In Progress", "Resolved"]
    item = await db.complaints.find_one({"id": cid, "user_id": user["id"]}, {"_id": 0})
    if not item:
        raise HTTPException(404, "Not found")
    cur = item["status"]
    idx = flow.index(cur) if cur in flow else 0
    nxt = flow[min(idx + 1, len(flow) - 1)]
    await db.complaints.update_one(
        {"id": cid},
        {
            "$set": {"status": nxt},
            "$push": {"timeline": {"status": nxt, "at": now_iso(), "note": f"Moved to {nxt}"}},
        },
    )
    item = await db.complaints.find_one({"id": cid}, {"_id": 0})
    return item


# ---------------- Amenity Bookings ----------------
AMENITIES = [
    {"id": "gym", "name": "Gym", "icon": "barbell-outline"},
    {"id": "pool", "name": "Swimming Pool", "icon": "water-outline"},
    {"id": "hall", "name": "Community Hall", "icon": "business-outline"},
    {"id": "court", "name": "Tennis Court", "icon": "tennisball-outline"},
    {"id": "rooftop", "name": "Rooftop Lounge", "icon": "wine-outline"},
]
SLOTS = ["08:00-09:00", "09:00-10:00", "10:00-11:00", "17:00-18:00", "18:00-19:00", "19:00-20:00"]


@api_router.get("/amenities")
async def get_amenities():
    return {"amenities": AMENITIES, "slots": SLOTS}


@api_router.post("/bookings")
async def create_booking(payload: BookingIn, user: dict = Depends(current_user)):
    item = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "facility": payload.facility,
        "date": payload.date,
        "slot": payload.slot,
        "status": "Confirmed",
        "created_at": now_iso(),
    }
    await db.bookings.insert_one(item.copy())
    item.pop("_id", None)
    return item


@api_router.get("/bookings")
async def list_bookings(user: dict = Depends(current_user)):
    items = await db.bookings.find({"user_id": user["id"]}, {"_id": 0}).sort("date", -1).to_list(200)
    return items


# ---------------- Visitors ----------------
@api_router.post("/visitors")
async def create_visitor(payload: VisitorIn, user: dict = Depends(current_user)):
    code = uuid.uuid4().hex[:8].upper()
    item = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "name": payload.name,
        "purpose": payload.purpose,
        "valid_until": payload.valid_until,
        "code": code,
        "qr_payload": f"TRINGO|{code}|{user.get('flat_number','')}",
        "created_at": now_iso(),
    }
    await db.visitors.insert_one(item.copy())
    item.pop("_id", None)
    return item


@api_router.get("/visitors")
async def list_visitors(user: dict = Depends(current_user)):
    items = await db.visitors.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items


# ---------------- Payments ----------------
@api_router.get("/payments")
async def list_payments(user: dict = Depends(current_user)):
    items = await db.payments.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items


@api_router.post("/payments/{pid}/pay")
async def pay(pid: str, user: dict = Depends(current_user)):
    item = await db.payments.find_one({"id": pid, "user_id": user["id"]}, {"_id": 0})
    if not item:
        raise HTTPException(404, "Not found")
    await db.payments.update_one(
        {"id": pid}, {"$set": {"status": "paid", "paid_at": now_iso()}}
    )
    return {"ok": True}


# ---------------- Community ----------------
@api_router.get("/announcements")
async def list_announcements(user: dict = Depends(current_user)):
    items = await db.announcements.find(
        {"building_id": user.get("building_id")}, {"_id": 0}
    ).sort("created_at", -1).to_list(200)
    return items


@api_router.get("/posts")
async def list_posts(user: dict = Depends(current_user)):
    items = await db.posts.find(
        {"building_id": user.get("building_id")}, {"_id": 0}
    ).sort("created_at", -1).to_list(200)
    return items


@api_router.post("/posts")
async def create_post(payload: PostIn, user: dict = Depends(current_user)):
    item = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "user_name": user.get("name", "Resident"),
        "flat_number": user.get("flat_number"),
        "building_id": user.get("building_id"),
        "content": payload.content,
        "image_base64": payload.image_base64,
        "poll": (
            {"options": [{"label": o, "votes": 0} for o in payload.poll_options], "voters": []}
            if payload.poll_options else None
        ),
        "likes": [],
        "comments": [],
        "created_at": now_iso(),
    }
    await db.posts.insert_one(item.copy())
    item.pop("_id", None)
    return item


@api_router.post("/posts/{pid}/like")
async def like_post(pid: str, user: dict = Depends(current_user)):
    post = await db.posts.find_one({"id": pid}, {"_id": 0})
    if not post:
        raise HTTPException(404, "Not found")
    if user["id"] in post.get("likes", []):
        await db.posts.update_one({"id": pid}, {"$pull": {"likes": user["id"]}})
    else:
        await db.posts.update_one({"id": pid}, {"$push": {"likes": user["id"]}})
    return await db.posts.find_one({"id": pid}, {"_id": 0})


@api_router.post("/posts/{pid}/comment")
async def comment_post(pid: str, payload: CommentIn, user: dict = Depends(current_user)):
    c = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "user_name": user.get("name", "Resident"),
        "content": payload.content,
        "at": now_iso(),
    }
    await db.posts.update_one({"id": pid}, {"$push": {"comments": c}})
    return await db.posts.find_one({"id": pid}, {"_id": 0})


@api_router.post("/posts/{pid}/vote")
async def vote_post(pid: str, payload: dict, user: dict = Depends(current_user)):
    idx = int(payload.get("option_index", -1))
    post = await db.posts.find_one({"id": pid}, {"_id": 0})
    if not post or not post.get("poll"):
        raise HTTPException(404, "No poll")
    if user["id"] in post["poll"].get("voters", []):
        raise HTTPException(400, "Already voted")
    poll = post["poll"]
    if idx < 0 or idx >= len(poll["options"]):
        raise HTTPException(400, "Invalid option")
    poll["options"][idx]["votes"] += 1
    poll["voters"].append(user["id"])
    await db.posts.update_one({"id": pid}, {"$set": {"poll": poll}})
    return await db.posts.find_one({"id": pid}, {"_id": 0})


# ---------------- Marketplace ----------------
@api_router.get("/listings")
async def list_listings(category: Optional[str] = None, user: dict = Depends(current_user)):
    q = {"building_id": user.get("building_id")}
    if category:
        q["category"] = category
    items = await db.listings.find(q, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items


@api_router.post("/listings")
async def create_listing(payload: ListingIn, user: dict = Depends(current_user)):
    item = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "user_name": user.get("name", "Resident"),
        "flat_number": user.get("flat_number"),
        "building_id": user.get("building_id"),
        "title": payload.title,
        "price": payload.price,
        "description": payload.description,
        "category": payload.category,
        "image_base64": payload.image_base64,
        "created_at": now_iso(),
    }
    await db.listings.insert_one(item.copy())
    item.pop("_id", None)
    return item


# ---------------- Ask Tringo (mock assistant) ----------------
@api_router.post("/ask")
async def ask_tringo(payload: AskTringoIn, user: dict = Depends(current_user)):
    q = payload.question.lower()
    if "complaint" in q or "issue" in q:
        ans = "To raise a complaint, tap 'Raise Complaint' on Home. Choose priority and add a photo for fastest resolution."
    elif "amenity" in q or "book" in q or "gym" in q or "pool" in q:
        ans = "Open 'Book Amenities' on Home, pick a facility, date, and time slot. You'll get instant confirmation."
    elif "visitor" in q or "guest" in q:
        ans = "Tap 'Visitor Pass' on Home to generate a QR code valid for your guest's entry."
    elif "due" in q or "pay" in q or "payment" in q:
        ans = "Pending dues appear under 'Pay Dues'. Tap any due to pay securely. Payment history is in Profile."
    else:
        ans = f"I'm Tringo Assistant. I can help with complaints, bookings, visitors and dues. You asked: '{payload.question}'."
    return {"answer": ans}


# ---------------- Seed ----------------
@api_router.post("/seed")
async def seed():
    if await db.buildings.count_documents({}) > 0:
        return {"ok": True, "seeded": False}
    bid = str(uuid.uuid4())
    await db.buildings.insert_one({
        "id": bid,
        "name": "Marina Heights",
        "address": "Downtown · Tower A",
        "logo": "🏙️",
        "created_at": now_iso(),
    })
    units = []
    for floor in range(1, 6):
        for n in range(1, 5):
            units.append({
                "id": str(uuid.uuid4()),
                "building_id": bid,
                "flat_number": f"{floor}0{n}",
                "floor": floor,
            })
    await db.units.insert_many(units)
    await db.announcements.insert_many([
        {
            "id": str(uuid.uuid4()),
            "building_id": bid,
            "title": "Pool maintenance this Saturday",
            "body": "The pool will be closed from 8am–2pm for routine cleaning.",
            "category": "Maintenance",
            "created_at": now_iso(),
        },
        {
            "id": str(uuid.uuid4()),
            "building_id": bid,
            "title": "Community BBQ — Friday 7pm",
            "body": "Join your neighbours at the rooftop. RSVPs appreciated.",
            "category": "Event",
            "created_at": now_iso(),
        },
        {
            "id": str(uuid.uuid4()),
            "building_id": bid,
            "title": "New parking guidelines",
            "body": "Visitor parking is now limited to 2 hours between 9am–6pm.",
            "category": "Notice",
            "created_at": now_iso(),
        },
    ])
    return {"ok": True, "seeded": True}


@api_router.post("/seed-demo-payments")
async def seed_demo_payments(user: dict = Depends(current_user)):
    """Seeds 2 dues for the current user (idempotent)."""
    existing = await db.payments.count_documents({"user_id": user["id"]})
    if existing > 0:
        return {"ok": True}
    await db.payments.insert_many([
        {
            "id": str(uuid.uuid4()),
            "user_id": user["id"],
            "title": "Maintenance — Feb 2026",
            "amount": 1250.00,
            "currency": "USD",
            "status": "pending",
            "due_date": "2026-02-28",
            "created_at": now_iso(),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": user["id"],
            "title": "Parking Fee — Q1",
            "amount": 300.00,
            "currency": "USD",
            "status": "pending",
            "due_date": "2026-03-15",
            "created_at": now_iso(),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": user["id"],
            "title": "Maintenance — Jan 2026",
            "amount": 1250.00,
            "currency": "USD",
            "status": "paid",
            "paid_at": now_iso(),
            "due_date": "2026-01-31",
            "created_at": now_iso(),
        },
    ])
    return {"ok": True}


@api_router.get("/")
async def root():
    return {"ok": True, "service": "Tringo API"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def startup():
    if await db.buildings.count_documents({}) == 0:
        await seed()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
