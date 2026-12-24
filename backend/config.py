"""Environment configuration. Fails at startup, not on the first request."""
import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).parent
load_dotenv(BASE_DIR / ".env")

LOCAL_MODE = os.getenv("APP_MODE", "").lower() == "local"
if LOCAL_MODE and os.getenv("RENDER"):
    raise RuntimeError("APP_MODE=local must not be used on a deployed server")

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")
if not LOCAL_MODE and not (SUPABASE_URL and SUPABASE_KEY):
    raise RuntimeError(
        "Set SUPABASE_URL and SUPABASE_KEY, or APP_MODE=local for development. See .env.example"
    )

LOCAL_DIR = Path(os.getenv("LOCAL_DATA_DIR", BASE_DIR / ".local"))
LOCAL_ADMIN_EMAIL = os.getenv("LOCAL_ADMIN_EMAIL", "")
LOCAL_ADMIN_PASSWORD = os.getenv("LOCAL_ADMIN_PASSWORD", "")

ALLOWED_ORIGINS = [
    o.strip().rstrip("/")
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:4173").split(",")
    if o.strip()
]
DEPLOY_HOOK_URL = os.getenv("VERCEL_DEPLOY_HOOK_URL", "")


def key_type() -> str:
    """Which kind of Supabase key is set, without revealing it."""
    if LOCAL_MODE:
        return "local"
    if SUPABASE_KEY.startswith("sb_secret_"):
        return "secret"
    if SUPABASE_KEY.startswith("sb_publishable_"):
        return "publishable (wrong key)"
    return "legacy jwt"
