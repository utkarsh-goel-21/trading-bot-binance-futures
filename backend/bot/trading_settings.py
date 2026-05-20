from typing import Any

from bot.client import BinanceFuturesClient
from bot.exceptions import BinanceAPIError, ValidationError
from bot.logging_config import get_logger
from bot.schemas import normalize_futures_symbol


class TradingSettingsService:
    """
    Service for symbol-level Binance Futures trading settings.

    Important:
    - Leverage is changed with POST /fapi/v1/leverage
    - Margin type is changed with POST /fapi/v1/marginType
    - These are separate from placing orders.
    """

    VALID_MARGIN_TYPES = {"ISOLATED", "CROSSED"}

    def __init__(self, client: BinanceFuturesClient | None = None):
        self.client = client or BinanceFuturesClient()
        self.logger = get_logger("trading_bot.trading_settings")

    def change_leverage(self, symbol: str, leverage: int) -> dict[str, Any]:
        symbol = normalize_futures_symbol(symbol)

        if leverage < 1 or leverage > 125:
            raise ValidationError("Leverage must be between 1 and 125.")

        params = {
            "symbol": symbol,
            "leverage": leverage,
        }

        self.logger.info(
            "Changing leverage",
            extra={"extra_data": {"params": params}},
        )

        try:
            response = self.client.signed_request(
                method="POST",
                endpoint="/fapi/v1/leverage",
                params=params,
            )
        except BinanceAPIError as exc:
            response_data = getattr(exc, "response", {}) or {}
            code = response_data.get("code")
            message = str(response_data.get("msg", ""))

            # Binance can reject leverage reduction when an isolated-margin
            # position is already open. Do not auto-close positions.
            # Treat it as a safe skip so the UI can show a warning.
            if code == -4161 or "leverage reduction is not supported" in message.lower():
                response = {
                    "code": 200,
                    "msg": (
                        "Leverage was not changed because an isolated-margin open "
                        "position exists. Close the position first if you need to "
                        "reduce leverage."
                    ),
                    "symbol": symbol,
                    "leverage": leverage,
                    "skipped": True,
                    "reason": "isolated_open_position_blocks_leverage_reduction",
                    "original_error": response_data,
                }
                self.logger.warning(
                    "Skipped leverage change because isolated open position blocks reduction",
                    extra={"extra_data": {"response": response}},
                )
            else:
                raise
        if not isinstance(response, dict):
            raise ValidationError("Unexpected leverage response format.")
        
        self.logger.info(
            "Leverage changed or skipped",
            extra={"extra_data": {"response": response}},
        )
        return response


    def change_margin_type(self, symbol: str, margin_type: str) -> dict[str, Any]:
        symbol = normalize_futures_symbol(symbol)
        margin_type = margin_type.strip().upper()

        if margin_type == "CROSS":
            margin_type = "CROSSED"

        if margin_type not in self.VALID_MARGIN_TYPES:
            raise ValidationError("margin_type must be ISOLATED or CROSSED.")

        params = {
            "symbol": symbol,
            "marginType": margin_type,
        }

        self.logger.info(
            "Changing margin type",
            extra={"extra_data": {"params": params}},
        )

        try:
            response = self.client.signed_request(
                method="POST",
                endpoint="/fapi/v1/marginType",
                params=params,
            )

        except BinanceAPIError as exc:
            response_data = getattr(exc, "response", {}) or {}
            code = response_data.get("code")
            message = str(response_data.get("msg", ""))

            # Binance returns this when margin mode is already set.
            # Treating it as success makes the UI friendlier.
            if "No need to change margin type" in message:
                response = {
                    "code": 200,
                    "msg": "No need to change margin type.",
                    "symbol": symbol,
                    "marginType": margin_type,
                    "already_set": True,
                }
                # Binance does not allow margin type changes while a position exists.
                # We do not auto-close positions because that is unsafe.
                # Instead, skip margin type and allow leverage to still be applied.
            elif code == -4048 or "exists position" in message.lower():
                response = {
                    "code": 200,
                    "msg": (
                        "Margin type was not changed because an open position exists. "
                        "Close the position first if you need to switch margin mode."
                    ),
                    "symbol": symbol,
                    "marginType": margin_type,
                    "skipped": True,
                    "reason": "open_position_exists",
                    "original_error": response_data,
                }
                self.logger.warning(
                    "Skipped margin type change because position exists",
                    extra={"extra_data": {"response": response}},
                )
            else:
                raise

        if not isinstance(response, dict):
            raise ValidationError("Unexpected margin type response format.")

        self.logger.info(
            "Margin type changed or skipped",
            extra={"extra_data": {"response": response}},
        )

        return response

    def cancel_regular_open_orders(self, symbol: str) -> dict[str, Any]:
        """
        Cancel all regular open orders for a symbol.

        Uses DELETE /fapi/v1/allOpenOrders.
        """
        symbol = normalize_futures_symbol(symbol)

        self.logger.warning(
            "Cancelling all regular open orders",
            extra={"extra_data": {"symbol": symbol}},
        )

        response = self.client.signed_request(
            method="DELETE",
            endpoint="/fapi/v1/allOpenOrders",
            params={"symbol": symbol},
        )

        if not isinstance(response, dict):
            raise ValidationError(
                "Unexpected cancel regular open orders response format."
            )

        self.logger.info(
            "Regular open orders cancelled",
            extra={"extra_data": {"response": response}},
        )

        return response

    def cancel_algo_open_orders(self, symbol: str) -> dict[str, Any]:
        """
        Cancel all algo / conditional open orders for a symbol.

        Uses DELETE /fapi/v1/algoOpenOrders.
        """
        symbol = normalize_futures_symbol(symbol)

        self.logger.warning(
            "Cancelling all algo open orders",
            extra={"extra_data": {"symbol": symbol}},
        )

        response = self.client.signed_request(
            method="DELETE",
            endpoint="/fapi/v1/algoOpenOrders",
            params={"symbol": symbol},
        )

        if not isinstance(response, dict):
            raise ValidationError(
                "Unexpected cancel algo open orders response format."
            )

        self.logger.info(
            "Algo open orders cancelled",
            extra={"extra_data": {"response": response}},
        )

        return response

    def cleanup_symbol_orders(self, symbol: str) -> dict[str, Any]:
        """
        Cancel regular and algo open orders for a symbol.
        """
        symbol = normalize_futures_symbol(symbol)

        regular_response = self.cancel_regular_open_orders(symbol)

        try:
            algo_response = self.cancel_algo_open_orders(symbol)
        except BinanceAPIError as exc:
            response_data = getattr(exc, "response", {}) or {}
            message = str(response_data.get("msg", ""))

            # Some accounts/symbols may have no algo orders.
            # Keep cleanup friendly for testnet demo flow.
            if "not exist" in message.lower() or "no" in message.lower():
                algo_response = {
                    "code": 200,
                    "msg": "No algo open orders to cancel.",
                    "symbol": symbol,
                    "already_clean": True,
                }
            else:
                raise

        return {
            "symbol": symbol,
            "regular_orders": regular_response,
            "algo_orders": algo_response,
        }

    def apply_settings(
        self,
        symbol: str,
        margin_type: str,
        leverage: int,
    ) -> dict[str, Any]:
        """
        Apply margin mode first, then leverage.
        """
        margin_response = self.change_margin_type(
            symbol=symbol,
            margin_type=margin_type,
        )

        leverage_response = self.change_leverage(
            symbol=symbol,
            leverage=leverage,
        )

        return {
            "symbol": normalize_futures_symbol(symbol),
            "margin_type": margin_type.strip().upper(),
            "leverage": leverage,
            "margin_response": margin_response,
            "leverage_response": leverage_response,
        }