"""Data access. SupabaseStore is the real one; LocalStore lets the whole system
run on a laptop with no accounts. Both expose the same small interface."""
import hashlib
import hmac
import json
import secrets
import sqlite3
import threading
import uuid
from datetime import datetime, timezone

import config

BUCKET = "media"


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


class Conflict(Exception):
    """A unique value (slug, email) is already taken."""


class SupabaseStore:
    def __init__(self):
        from supabase import create_client
        self.db = create_client(config.SUPABASE_URL, config.SUPABASE_KEY)

    def _run(self, query):
        from postgrest.exceptions import APIError
        try:
            return query.execute()
        except APIError as e:
            if e.code == "23505":
                raise Conflict from e
            raise

    # -- rows --
    def list(self, table, *, order="position", desc=False, eq=None, limit=1000, offset=0):
        q = self.db.table(table).select("*")
        for k, v in (eq or {}).items():
            q = q.eq(k, v)
        return self._run(q.order(order, desc=desc).order("id").range(offset, offset + limit - 1)).data

    def count(self, table, eq=None):
        q = self.db.table(table).select("id", count="exact").limit(1)
        for k, v in (eq or {}).items():
            q = q.eq(k, v)
        return self._run(q).count or 0

    def get(self, table, id):
        rows = self._run(self.db.table(table).select("*").eq("id", id).limit(1)).data
        return rows[0] if rows else None

    def insert(self, table, row):
        return self._run(self.db.table(table).insert(row)).data[0]

    def update(self, table, id, changes):
        rows = self._run(self.db.table(table).update({**changes, "updated_at": now()}).eq("id", id)).data
        return rows[0] if rows else None

    def delete(self, table, id):
        return bool(self._run(self.db.table(table).delete().eq("id", id)).data)

    # -- settings --
    def settings(self):
        return {r["key"]: r["value"] for r in self._run(self.db.table("site_settings").select("*")).data}

    def save_setting(self, key, value):
        self._run(self.db.table("site_settings").upsert({"key": key, "value": value, "updated_at": now()}))

    # -- media --
    def upload(self, name, data, content_type, base_url):
        bucket = self.db.storage.from_(BUCKET)
        bucket.upload(name, data, {"content-type": content_type, "cache-control": "31536000"})
        return bucket.get_public_url(name).rstrip("?")

    # -- staff --
    @staticmethod
    def _user(u):
        return {
            "id": u.id, "email": u.email,
            "role": (u.app_metadata or {}).get("role"),
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }

    def user_for_token(self, token):
        from supabase import AuthApiError
        try:
            res = self.db.auth.get_user(token)
        except AuthApiError:
            return None
        return self._user(res.user) if res and res.user else None

    def users(self):
        return [self._user(u) for u in self.db.auth.admin.list_users(per_page=200)]

    def create_user(self, email, password, role):
        from supabase import AuthApiError
        try:
            res = self.db.auth.admin.create_user({
                "email": email, "password": password, "email_confirm": True,
                "app_metadata": {"role": role},
            })
        except AuthApiError as e:
            if e.code in ("email_exists", "user_already_exists"):
                raise Conflict from e
            raise
        return self._user(res.user)

    def set_password(self, id, password):
        self.db.auth.admin.update_user_by_id(id, {"password": password})

    def delete_user(self, id):
        self.db.auth.admin.delete_user(id)


class LocalStore:
    """SQLite with one JSON document per row. Development only."""
    UNIQUE = {"services": "slug", "plans": "slug", "products": "slug"}

    def __init__(self):
        config.LOCAL_DIR.mkdir(parents=True, exist_ok=True)
        self.media_dir = config.LOCAL_DIR / "media"
        self.media_dir.mkdir(exist_ok=True)
        self.lock = threading.RLock()
        self.con = sqlite3.connect(config.LOCAL_DIR / "dev.db", check_same_thread=False)
        self.con.execute("create table if not exists docs (tbl text, id text, data text, primary key (tbl, id))")
        self.sessions = {}
        if config.LOCAL_ADMIN_EMAIL and config.LOCAL_ADMIN_PASSWORD and not self._all("users"):
            self.create_user(config.LOCAL_ADMIN_EMAIL, config.LOCAL_ADMIN_PASSWORD, "admin")

    def _all(self, table):
        with self.lock:
            return [json.loads(d) for (d,) in self.con.execute("select data from docs where tbl=?", (table,))]

    def _put(self, table, id, row):
        with self.lock, self.con:
            self.con.execute("insert or replace into docs values (?,?,?)", (table, id, json.dumps(row)))

    def _check_unique(self, table, row, id=None):
        col = self.UNIQUE.get(table)
        if col and any(r[col] == row.get(col) and r["id"] != id for r in self._all(table)):
            raise Conflict

    def list(self, table, *, order="position", desc=False, eq=None, limit=1000, offset=0):
        rows = [r for r in self._all(table) if all(r.get(k) == v for k, v in (eq or {}).items())]
        rows.sort(key=lambda r: r["id"])
        rows.sort(key=lambda r: r[order], reverse=desc)
        return rows[offset:offset + limit]

    def count(self, table, eq=None):
        return len(self.list(table, order="id", eq=eq, limit=10**9))

    def get(self, table, id):
        return next((r for r in self._all(table) if r["id"] == id), None)

    def insert(self, table, row):
        with self.lock:
            self._check_unique(table, row)
            row = {"id": str(uuid.uuid4()), "created_at": now(), "updated_at": now(), **row}
            self._put(table, row["id"], row)
        return row

    def update(self, table, id, changes):
        with self.lock:
            row = self.get(table, id)
            if not row:
                return None
            row = {**row, **changes, "updated_at": now()}
            self._check_unique(table, row, id)
            self._put(table, id, row)
        return row

    def delete(self, table, id):
        with self.lock, self.con:
            return self.con.execute("delete from docs where tbl=? and id=?", (table, id)).rowcount > 0

    def settings(self):
        return {r["key"]: r["value"] for r in self._all("site_settings")}

    def save_setting(self, key, value):
        self._put("site_settings", key, {"key": key, "value": value})

    def upload(self, name, data, content_type, base_url):
        (self.media_dir / name).write_bytes(data)
        return f"{base_url.rstrip('/')}/media/{name}"

    @staticmethod
    def _hash(password, salt):
        return hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=2**14, r=8, p=1).hex()

    @staticmethod
    def _user(u):
        return {k: u[k] for k in ("id", "email", "role", "created_at")}

    def login(self, email, password):
        for u in self._all("users"):
            if u["email"] == email.lower() and hmac.compare_digest(u["hash"], self._hash(password, u["salt"])):
                token = secrets.token_urlsafe(32)
                self.sessions[token] = u["id"]
                return token
        return None

    def user_for_token(self, token):
        u = self.get("users", self.sessions.get(token, ""))
        return self._user(u) if u else None

    def users(self):
        return [self._user(u) for u in self._all("users")]

    def create_user(self, email, password, role):
        if any(u["email"] == email.lower() for u in self._all("users")):
            raise Conflict
        salt = secrets.token_hex(16)
        return self._user(self.insert("users", {
            "email": email.lower(), "role": role, "salt": salt, "hash": self._hash(password, salt)}))

    def set_password(self, id, password):
        salt = secrets.token_hex(16)
        self.update("users", id, {"salt": salt, "hash": self._hash(password, salt)})

    def delete_user(self, id):
        self.delete("users", id)


store = LocalStore() if config.LOCAL_MODE else SupabaseStore()
