class TradingBotError(Exception):
    """Base exception for the trading bot."""


class ConfigError(TradingBotError):
    """Raised when configuration is missing or invalid."""


class ValidationError(TradingBotError):
    """Raised when user input validation fails."""


class BinanceAPIError(TradingBotError):
    """Raised when Binance API returns an error response."""

    def __init__(self, message: str, status_code: int | None = None, response: dict | None = None):
        super().__init__(message)
        self.status_code = status_code
        self.response = response or {}


class NetworkError(TradingBotError):
    """Raised when a network request fails."""


class OrderPlacementError(TradingBotError):
    """Raised when order placement fails."""