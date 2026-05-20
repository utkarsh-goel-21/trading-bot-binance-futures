from pathlib import Path

from fastapi import APIRouter, Query

from bot.config import get_settings
from bot.exceptions import ValidationError


router = APIRouter(prefix="/logs", tags=["Logs"])


ALLOWED_LOG_FILES = {
    "app": "app.log",
    "orders": "orders.log",
    "errors": "errors.log",
}


@router.get("")
def list_logs():
    settings = get_settings()

    files = []

    for key, filename in ALLOWED_LOG_FILES.items():
        path = settings.log_dir / filename

        files.append(
            {
                "key": key,
                "filename": filename,
                "exists": path.exists(),
                "size_bytes": path.stat().st_size if path.exists() else 0,
            }
        )

    return {
        "success": True,
        "data": files,
    }


@router.get("/{log_key}")
def read_log(
    log_key: str,
    lines: int = Query(default=100, ge=1, le=1000),
):
    if log_key not in ALLOWED_LOG_FILES:
        raise ValidationError("Invalid log_key. Use app, orders, or errors.")

    settings = get_settings()
    path: Path = settings.log_dir / ALLOWED_LOG_FILES[log_key]

    if not path.exists():
        return {
            "success": True,
            "data": {
                "log_key": log_key,
                "lines": [],
            },
        }

    content = path.read_text(encoding="utf-8", errors="replace").splitlines()

    return {
        "success": True,
        "data": {
            "log_key": log_key,
            "filename": path.name,
            "lines": content[-lines:],
        },
    }