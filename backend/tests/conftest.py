import os
import sys
import tempfile
from pathlib import Path

os.environ.update(
    APP_MODE="local", LOCAL_DATA_DIR=tempfile.mkdtemp(prefix="cstech-test-"),
    LOCAL_ADMIN_EMAIL="admin@example.com", LOCAL_ADMIN_PASSWORD="test-password-1",
    VERCEL_DEPLOY_HOOK_URL="",
)
sys.path.insert(0, str(Path(__file__).parent.parent))
