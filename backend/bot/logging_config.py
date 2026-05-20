import json
import logging
from logging.handlers import RotatingFileHandler
from pathlib import Path
from typing import Any

from bot.config import get_settings


SENSITIVE_KEYS = {
    "x-mbx-apikey",
    "signature",
    "api_key",
    "apikey",
    "apisecret",
    "secret",
    "binance_api_secret",
}


def redact_sensitive_data(data: Any) -> Any:
    """
    Recursively redact sensitive values before logging.
    """
    if isinstance(data, dict):
        redacted = {}
        for key, value in data.items():
            if key.lower() in SENSITIVE_KEYS:
                redacted[key] = "***REDACTED***"
            else:
                redacted[key] = redact_sensitive_data(value)
        return redacted

    if isinstance(data, list):
        return [redact_sensitive_data(item) for item in data]

    return data


class JsonFormatter(logging.Formatter):
    """
    Simple JSON formatter for clean machine-readable logs.
    """

    def format(self, record: logging.LogRecord) -> str:
        log_data = {
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "time": self.formatTime(record, self.datefmt),
        }

        if hasattr(record, "extra_data"):
            log_data["data"] = redact_sensitive_data(record.extra_data)

        if record.exc_info:
            log_data["exception"] = self.formatException(record.exc_info)

        return json.dumps(log_data, ensure_ascii=False)


def _create_file_handler(path: Path, level: int) -> RotatingFileHandler:
    handler = RotatingFileHandler(
        filename=path,
        maxBytes=1_000_000,
        backupCount=5,
        encoding="utf-8",
    )
    handler.setLevel(level)
    handler.setFormatter(JsonFormatter())
    return handler


def setup_logging() -> None:
    settings = get_settings()
    settings.ensure_log_dir()

    level = getattr(logging, settings.log_level.upper(), logging.INFO)

    root_logger = logging.getLogger()
    root_logger.setLevel(level)

    # Avoid duplicate handlers when app reloads.
    if root_logger.handlers:
        root_logger.handlers.clear()

    app_log = _create_file_handler(settings.log_dir / "app.log", level)
    orders_log = _create_file_handler(settings.log_dir / "orders.log", logging.INFO)
    errors_log = _create_file_handler(settings.log_dir / "errors.log", logging.ERROR)

    console_handler = logging.StreamHandler()
    console_handler.setLevel(level)
    console_handler.setFormatter(logging.Formatter("%(levelname)s | %(name)s | %(message)s"))

    root_logger.addHandler(app_log)
    root_logger.addHandler(errors_log)
    root_logger.addHandler(console_handler)

    orders_logger = logging.getLogger("trading_bot.orders")
    orders_logger.setLevel(logging.INFO)
    orders_logger.addHandler(orders_log)
    orders_logger.propagate = True

    # Prevent httpx/httpcore from printing full signed URLs containing signatures.
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)