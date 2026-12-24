"""CS-Tech API: public content + enquiries, and the staff endpoints behind the admin panel."""
import io
import logging
import time
import uuid
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import ValidationError

import config
import content
import seed
from models import (
    COLLECTIONS, SETTINGS, EnquiryIn, EnquiryStatus, EnquiryUpdate, LoginIn, PasswordIn,
    PriceChanges, Reorder, UserIn,
)
from store import Conflict, store

log = logging.getLogger("cstech")


@asynccontextmanager
async def lifespan(_app):
    if config.LOCAL_MODE:
        seed.run()  # fills an empty local database only
    yield


app = FastAPI(title="CS-Tech API", lifespan=lifespan)


# Registered before CORS so error responses still carry CORS headers.
@app.middleware("http")
async def errors(request: Request, call_next):
    try:
        return await call_next(request)
    except Conflict:
        return JSONResponse({"detail": "That name is already in use. Choose another."}, 409)
    except Exception as e:
        if getattr(e, "code", None) == "42501":
            return JSONResponse({"detail": "Database permission denied: wrong SUPABASE_KEY."}, 503)
        log.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse({"detail": "Something went wrong on the server. Try again."}, 500)


app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


# ---------- auth ----------

def verify_staff(request: Request) -> dict:
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    user = store.user_for_token(token) if scheme.lower() == "bearer" and token else None
    if not user:
        raise HTTPException(401, "Please sign in again.")
    # A login without a role is not staff, even if public sign-ups are left on by mistake.
    if user["role"] not in ("admin", "editor"):
        raise HTTPException(403, "This account has no staff access.")
    return user


def verify_admin(user: Annotated[dict, Depends(verify_staff)]) -> dict:
    if user["role"] != "admin":
        raise HTTPException(403, "Only admins can do this.")
    return user


Staff = Annotated[dict, Depends(verify_staff)]
Admin = Annotated[dict, Depends(verify_admin)]


# ---------- rate limiting (per process, enough for a single instance) ----------

_hits: dict[str, deque] = defaultdict(deque)


def limit(key: str, times: int, seconds: int):
    t = time.monotonic()
    if len(_hits) > 5000:
        for k in [k for k, v in _hits.items() if not v or v[-1] < t - 3600]:
            del _hits[k]
    q = _hits[key]
    while q and q[0] < t - seconds:
        q.popleft()
    if len(q) >= times:
        raise HTTPException(429, "Too many requests. Please wait a few minutes and try again.")
    q.append(t)


def client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for", "")
    return fwd.split(",")[0].strip() or (request.client.host if request.client else "?")


# ---------- public ----------

@app.get("/")
def root():
    return {"service": "cstech-api"}


@app.get("/health")
def health():
    try:
        store.count("services")
        db = "ok"
    except Exception as e:
        log.warning("Health check: %r", e)
        db = f"error: {type(e).__name__}"
    return {"supabase_key_type": config.key_type(), "database": db}


@app.api_route("/keep-alive", methods=["GET", "HEAD"])
def keep_alive():
    """For a cron job: wakes this server and reads real rows from the database, never the cache."""
    try:
        plans = store.list("plans", eq={"published": True})
    except Exception as e:
        log.error("Keep-alive read failed: %r", e)
        raise HTTPException(503, "Could not read from the database.")
    return JSONResponse(
        {"ok": True, "plans": [{"name": p["name"], "price": p["price"]} for p in plans]},
        headers={"Cache-Control": "no-store"},
    )


@app.get("/content")
def get_content(request: Request):
    body, etag = content.get()
    headers = {"ETag": etag, "Cache-Control": "no-cache"}
    if etag in request.headers.get("if-none-match", ""):
        return Response(status_code=304, headers=headers)
    return Response(body, media_type="application/json", headers=headers)


@app.post("/enquiry", status_code=201)
def create_enquiry(data: EnquiryIn, request: Request):
    limit(f"enquiry:{client_ip(request)}", 5, 600)
    limit("enquiry:all", 200, 3600)  # the header above can be faked, so cap the total too
    if not data.website:
        store.insert("enquiries", {**data.model_dump(exclude={"website"}), "status": "New", "notes": ""})
    return {"ok": True}


# ---------- staff: enquiries ----------

@app.get("/admin/me")
def me(user: Staff):
    return user


@app.get("/admin/summary")
def summary(_: Staff):
    return {
        "enquiries": {s: store.count("enquiries", {"status": s}) for s in ("New", "Contacted", "Closed")},
        "recent": store.list("enquiries", order="created_at", desc=True, limit=5),
        **{name: store.count(name, {"published": True}) for name in COLLECTIONS},
    }


@app.get("/admin/enquiries")
def list_enquiries(_: Staff, status: EnquiryStatus | None = None,
                   page: Annotated[int, Query(ge=1)] = 1):
    eq = {"status": status} if status else None
    size = 25
    return {
        "items": store.list("enquiries", order="created_at", desc=True, eq=eq,
                            limit=size, offset=(page - 1) * size),
        "total": store.count("enquiries", eq), "page_size": size,
    }


def _uuid(id: str) -> str:
    try:
        return str(uuid.UUID(id))
    except ValueError:
        raise HTTPException(404, "Not found.")


Id = Annotated[str, Depends(_uuid)]


def found(row):
    if not row:
        raise HTTPException(404, "Not found. It may have been deleted.")
    return row


@app.put("/admin/enquiries/{id}")
def update_enquiry(id: Id, data: EnquiryUpdate, _: Staff):
    return found(store.update("enquiries", id, data.model_dump()))


@app.delete("/admin/enquiries/{id}", status_code=204)
def delete_enquiry(id: Id, _: Admin):
    found(store.delete("enquiries", id))


# ---------- staff: prices ----------

def _validate(model, data):
    try:
        return model.model_validate(data)
    except ValidationError as e:
        # Same shape as FastAPI's own errors, so the admin forms handle one format.
        raise HTTPException(422, [
            {"loc": ["body", *err["loc"]], "msg": err["msg"]} for err in e.errors()
        ])


def _fields(name: str, row: dict) -> dict:
    return {k: v for k, v in row.items() if k in COLLECTIONS[name].model_fields}


@app.patch("/admin/prices")
def change_prices(data: PriceChanges, _: Staff):
    ready = []
    for c in data.changes:  # check every change before saving any
        row = found(store.get(c.collection, _uuid(c.id)))
        merged = {**_fields(c.collection, row), "price": c.price, "compare_at_price": c.compare_at_price}
        item = _validate(COLLECTIONS[c.collection], merged).model_dump()
        ready.append((c.collection, row["id"], {k: item[k] for k in ("price", "compare_at_price")}))
    try:
        for collection, id, changes in ready:
            store.update(collection, id, changes)
    finally:
        content.changed()
    return {"updated": len(ready)}


# ---------- staff: settings ----------

@app.get("/admin/settings")
def get_settings(_: Staff):
    saved = store.settings()
    return {k: m.model_validate(saved[k]).model_dump() for k, m in SETTINGS.items() if k in saved}


@app.put("/admin/settings/{key}")
def save_settings(key: str, data: dict, _: Staff):
    if key not in SETTINGS:
        raise HTTPException(404, "Unknown settings section.")
    value = _validate(SETTINGS[key], data).model_dump()
    store.save_setting(key, value)
    content.changed()
    return value


# ---------- staff: images ----------

MAX_UPLOAD = 8 * 1024 * 1024


@app.post("/admin/media", status_code=201)
def upload_media(file: UploadFile, request: Request, _: Staff):
    data = file.file.read(MAX_UPLOAD + 1)
    if len(data) > MAX_UPLOAD:
        raise HTTPException(413, "The image is larger than 8 MB.")
    try:
        img = Image.open(io.BytesIO(data), formats=["JPEG", "PNG", "WEBP"])
        if img.width * img.height > 40_000_000:
            raise HTTPException(413, "The image has too many pixels. Resize it first.")
        img = ImageOps.exif_transpose(img)
        img = img.convert("RGBA" if "A" in img.getbands() or "transparency" in img.info else "RGB")
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError):
        raise HTTPException(415, "Use a JPG, PNG or WebP image.")
    # Re-encoding drops location metadata and keeps pages light on phones.
    img.thumbnail((1600, 1600))
    out = io.BytesIO()
    img.save(out, "WEBP", quality=82)
    url = store.upload(f"{uuid.uuid4().hex}.webp", out.getvalue(), "image/webp", str(request.base_url))
    return {"url": url}


# ---------- admin: staff logins ----------

@app.get("/admin/users")
def list_users(_: Admin):
    return store.users()


@app.post("/admin/users", status_code=201)
def create_user(data: UserIn, _: Admin):
    try:
        return store.create_user(data.email, data.password, data.role)
    except Conflict:
        raise HTTPException(409, "Someone already uses that email.")


@app.put("/admin/users/{id}/password", status_code=204)
def set_password(id: Id, data: PasswordIn, _: Admin):
    store.set_password(id, data.password)


@app.delete("/admin/users/{id}", status_code=204)
def delete_user(id: Id, user: Admin):
    if id == user["id"]:
        raise HTTPException(400, "You can't delete your own login.")
    store.delete_user(id)


# ---------- local development only ----------

if config.LOCAL_MODE:
    app.mount("/media", StaticFiles(directory=store.media_dir), name="media")

    @app.post("/auth/local-login")
    def local_login(data: LoginIn, request: Request):
        limit(f"login:{client_ip(request)}", 20, 300)
        token = store.login(data.email, data.password)
        if not token:
            raise HTTPException(401, "Wrong email or password.")
        return {"access_token": token}


# ---------- staff: collections (generic, so these routes come last) ----------

def _collection(name: str) -> str:
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown section.")
    return name


Collection = Annotated[str, Depends(_collection)]


@app.get("/admin/c/{name}")
def list_items(name: Collection, _: Staff):
    return store.list(name)


@app.post("/admin/c/{name}", status_code=201)
def create_item(name: Collection, data: dict, _: Staff):
    item = _validate(COLLECTIONS[name], data).model_dump()
    rows = store.list(name)
    item["position"] = max((r["position"] for r in rows), default=-1) + 1
    row = store.insert(name, item)
    content.changed()
    return row


@app.post("/admin/c/{name}/reorder", status_code=204)
def reorder(name: Collection, data: Reorder, _: Staff):
    current = {r["id"]: r["position"] for r in store.list(name)}
    if set(data.ids) != set(current) or len(data.ids) != len(current):
        raise HTTPException(409, "The list changed since you opened it. Reload and try again.")
    try:
        for i, id in enumerate(data.ids):
            if current[id] != i:
                store.update(name, id, {"position": i})
    finally:
        content.changed()


@app.put("/admin/c/{name}/{id}")
def update_item(name: Collection, id: Id, data: dict, _: Staff):
    seen = data.pop("updated_at", None)
    row = found(store.get(name, id))
    if seen and seen != row["updated_at"]:
        raise HTTPException(409, "Someone else changed this since you opened it. Reload and try again.")
    item = _validate(COLLECTIONS[name], data).model_dump(exclude={"position"})
    row = found(store.update(name, id, item))
    content.changed()
    return row


@app.delete("/admin/c/{name}/{id}", status_code=204)
def delete_item(name: Collection, id: Id, _: Staff):
    found(store.delete(name, id))
    content.changed()
