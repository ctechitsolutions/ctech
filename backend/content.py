"""The public content bundle: one request gives the website everything it shows."""
import hashlib
import json
import logging
import threading

import httpx

import config
from models import COLLECTIONS, SETTINGS
from store import store

log = logging.getLogger("cstech.content")
_lock = threading.Lock()
_cached: tuple[bytes, str] | None = None
_version = 0
_timer: threading.Timer | None = None
REBUILD_DELAY = 60  # seconds after the last change
PRIVATE = {"created_at", "updated_at", "published"}


def build() -> dict:
    saved = store.settings()
    out = {"settings": {
        # through the model, so fields added after a save get their defaults
        k: model.model_validate(saved[k]).model_dump() for k, model in SETTINGS.items() if k in saved
    }}
    for name in COLLECTIONS:
        out[name] = [
            {k: v for k, v in row.items() if k not in PRIVATE}
            for row in store.list(name, eq={"published": True})
        ]
    return out


def get() -> tuple[bytes, str]:
    """(json body, etag), cached until something is edited."""
    global _cached
    with _lock:
        if _cached:
            return _cached
        version = _version
    body = json.dumps(build(), ensure_ascii=False, separators=(",", ":")).encode()
    result = (body, f'"{hashlib.sha256(body).hexdigest()[:20]}"')
    with _lock:
        if version == _version:  # don't cache a bundle that an edit has already outdated
            _cached = result
    return result


def _rebuild_site():
    try:
        httpx.post(config.DEPLOY_HOOK_URL, timeout=15).raise_for_status()
    except httpx.HTTPError as e:
        log.error("Site rebuild request failed: %s", type(e).__name__)


def changed():
    """Call after every content write."""
    global _cached, _version, _timer
    with _lock:
        _cached = None
        _version += 1
        if config.DEPLOY_HOOK_URL:
            if _timer:
                _timer.cancel()
            _timer = threading.Timer(REBUILD_DELAY, _rebuild_site)
            _timer.daemon = True
            _timer.start()
