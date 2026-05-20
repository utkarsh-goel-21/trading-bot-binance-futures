from typing import Any

from bot.client import BinanceFuturesClient
from bot.exceptions import BinanceAPIError, NetworkError, OrderPlacementError, ValidationError
from bot.logging_config import get_logger
from bot.schemas import BinanceOrderPayload, OrderResponseSummary
from bot.validators import (
    build_binance_order_payload,
    summarize_binance_order_response,
    validate_order_request,
)


class OrderService:
    """
    High-level order service used by CLI, API, and UI.

    This service keeps order placement logic separate from:
    - raw Binance HTTP client
    - CLI commands
    - FastAPI routes
    - frontend/UI
    """

    def __init__(self, client: BinanceFuturesClient | None = None):
        self.client = client or BinanceFuturesClient()
        self.logger = get_logger("trading_bot.orders")

    def place_order(self, order_data: dict[str, Any]) -> OrderResponseSummary:
        """
        Validate user input, build Binance payload, place order, and return clean summary.
        """
        try:
            order_request = validate_order_request(order_data)
            payload = build_binance_order_payload(order_request)

            self._log_order_request(payload)

            response = self._place_binance_order(payload)

            summary_data = summarize_binance_order_response(response)
            summary = OrderResponseSummary.model_validate(summary_data)

            self._log_order_success(summary)

            return summary

        except ValidationError:
            self.logger.warning(
                "Order validation failed",
                extra={"extra_data": {"order_data": order_data}},
                exc_info=True,
            )
            raise

        except (BinanceAPIError, NetworkError) as exc:
            self.logger.error(
                "Order placement failed",
                extra={"extra_data": {"order_data": order_data, "error": str(exc)}},
                exc_info=True,
            )
            raise OrderPlacementError(str(exc)) from exc

        except Exception as exc:
            self.logger.error(
                "Unexpected order placement error",
                extra={"extra_data": {"order_data": order_data, "error": str(exc)}},
                exc_info=True,
            )
            raise OrderPlacementError("Unexpected error while placing order.") from exc

    def _place_binance_order(self, payload: BinanceOrderPayload) -> dict[str, Any]:
        """
        Place MARKET or LIMIT order using Binance Futures New Order endpoint.
        """
        response = self.client.signed_request(
            method="POST",
            endpoint="/fapi/v1/order",
            params=payload.to_api_params(),
        )

        if not isinstance(response, dict):
            raise OrderPlacementError("Unexpected Binance response format.")

        return response

    def _log_order_request(self, payload: BinanceOrderPayload) -> None:
        self.logger.info(
            "Placing order",
            extra={
                "extra_data": {
                    "payload": payload.to_api_params(),
                }
            },
        )

    def _log_order_success(self, summary: OrderResponseSummary) -> None:
        self.logger.info(
            "Order placed successfully",
            extra={
                "extra_data": {
                    "order_id": summary.order_id,
                    "client_order_id": summary.client_order_id,
                    "symbol": summary.symbol,
                    "status": summary.status,
                    "executed_qty": summary.executed_qty,
                    "avg_price": summary.avg_price,
                }
            },
        )