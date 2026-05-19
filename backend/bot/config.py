from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from bot.exceptions import ConfigError


class Settings(BaseSettings):
    """
    Application settings loaded from environment variables or .env file.

    Secrets are stored using SecretStr so they are not accidentally printed.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    binance_api_key: str = Field(default="", alias="BINANCE_API_KEY")
    binance_api_secret: SecretStr = Field(default=SecretStr(""), alias="BINANCE_API_SECRET")

    binance_futures_base_url: str = Field(
        default="https://testnet.binancefuture.com",
        alias="BINANCE_FUTURES_BASE_URL",
    )

    binance_recv_window: int = Field(default=5000, alias="BINANCE_RECV_WINDOW")
    request_timeout_seconds: float = Field(default=10.0, alias="REQUEST_TIMEOUT_SECONDS")

    log_level: str = Field(default="INFO", alias="LOG_LEVEL")
    log_dir: Path = Field(default=Path("logs"), alias="LOG_DIR")

    testnet_mode: bool = Field(default=True, alias="TESTNET_MODE")

    @field_validator("binance_futures_base_url")
    @classmethod
    def clean_base_url(cls, value: str) -> str:
        value = value.strip().rstrip("/")
        if not value.startswith("https://"):
            raise ValueError("BINANCE_FUTURES_BASE_URL must start with https://")
        return value

    @field_validator("binance_recv_window")
    @classmethod
    def validate_recv_window(cls, value: int) -> int:
        if value <= 0:
            raise ValueError("BINANCE_RECV_WINDOW must be positive")
        return value

    @field_validator("request_timeout_seconds")
    @classmethod
    def validate_timeout(cls, value: float) -> float:
        if value <= 0:
            raise ValueError("REQUEST_TIMEOUT_SECONDS must be positive")
        return value

    def validate_credentials(self) -> None:
        if not self.binance_api_key:
            raise ConfigError("Missing BINANCE_API_KEY in environment variables or .env file.")

        if not self.binance_api_secret.get_secret_value():
            raise ConfigError("Missing BINANCE_API_SECRET in environment variables or .env file.")

    def ensure_log_dir(self) -> None:
        self.log_dir.mkdir(parents=True, exist_ok=True)


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.ensure_log_dir()
    return settings