from typing import Any

from bot.client import BinanceFuturesClient
from bot.exceptions import BinanceAPIError, NetworkError, OrderPlacementError, ValidationError
from bot.logging_config import get_logger
from bot.schemas import (
    BinanceAlgoOrderPayload,
    BinanceOrderPayload,
    OrderResponseSummary,
    OrderType,
)
from bot.validators import (
    build_binance_algo_order_payload,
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

            if order_request.order_type == OrderType.STOP_LIMIT:
                payload = build_binance_algo_order_payload(order_request)
                return self.place_algo_order_payload(payload)

            payload = build_binance_order_payload(order_request)
            self._log_order_request(payload, endpoint="/fapi/v1/order")
            response = self._place_binance_order(payload)

            summary = self._build_summary(response)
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

    def place_algo_order_payload(self, payload: BinanceAlgoOrderPayload) -> OrderResponseSummary:
        """
        Place a Binance algo order payload directly.

        Used by:
        - STOP_LIMIT single orders
        - Synthetic OCO legs
        """
        try:
            self._log_order_request(payload, endpoint="/fapi/v1/algoOrder")
            response = self._place_binance_algo_order(payload)

            summary = self._build_summary(response)
            self._log_order_success(summary)

            return summary

        except (BinanceAPIError, NetworkError) as exc:
            self.logger.error(
                "Algo order placement failed",
                extra={"extra_data": {"payload": payload.to_api_params(), "error": str(exc)}},
                exc_info=True,
            )
            raise OrderPlacementError(str(exc)) from exc

    def cancel_algo_order(
        self,
        algo_id: int | None = None,
        client_algo_id: str | None = None,
    ) -> dict[str, Any]:
        """
        Cancel an active Binance algo order.

        Binance requires either algoId or clientAlgoId for this endpoint.
        """
        if algo_id is None and client_algo_id is None:
            raise ValidationError("Either algo_id or client_algo_id is required.")

        params: dict[str, Any] = {}

        if algo_id is not None:
            params["algoId"] = algo_id

        if client_algo_id is not None:
            params["clientAlgoId"] = client_algo_id

        self.logger.info(
            "Cancelling algo order",
            extra={"extra_data": {"params": params}},
        )

        response = self.client.signed_request(
            method="DELETE",
            endpoint="/fapi/v1/algoOrder",
            params=params,
        )

        if not isinstance(response, dict):
            raise OrderPlacementError("Unexpected Binance cancel algo response format.")

        self.logger.info(
            "Algo order cancelled",
            extra={"extra_data": {"response": response}},
        )

        return response

    def query_algo_order(
        self,
        algo_id: int | None = None,
        client_algo_id: str | None = None,
    ) -> dict[str, Any]:
        """
        Query an algo order status.
        """
        if algo_id is None and client_algo_id is None:
            raise ValidationError("Either algo_id or client_algo_id is required.")

        params: dict[str, Any] = {}

        if algo_id is not None:
            params["algoId"] = algo_id

        if client_algo_id is not None:
            params["clientAlgoId"] = client_algo_id

        response = self.client.signed_request(
            method="GET",
            endpoint="/fapi/v1/algoOrder",
            params=params,
        )

        if not isinstance(response, dict):
            raise OrderPlacementError("Unexpected Binance query algo response format.")

        return response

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

    def _place_binance_algo_order(self, payload: BinanceAlgoOrderPayload) -> dict[str, Any]:
        """
        Place Binance conditional algo order.
        """
        response = self.client.signed_form_post(
            endpoint="/fapi/v1/algoOrder",
            params=payload.to_api_params(),
        )

        if not isinstance(response, dict):
            raise OrderPlacementError("Unexpected Binance algo response format.")

        return response

    def _build_summary(self, response: dict[str, Any]) -> OrderResponseSummary:
        summary_data = summarize_binance_order_response(response)
        return OrderResponseSummary.model_validate(summary_data)

    def _log_order_request(
        self,
        payload: BinanceOrderPayload | BinanceAlgoOrderPayload,
        endpoint: str,
    ) -> None:
        self.logger.info(
            "Placing order",
            extra={
                "extra_data": {
                    "endpoint": endpoint,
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
                    "algo_id": summary.algo_id,
                    "client_order_id": summary.client_order_id,
                    "client_algo_id": summary.client_algo_id,
                    "symbol": summary.symbol,
                    "status": summary.status,
                    "order_type": summary.order_type,
                    "executed_qty": summary.executed_qty,
                    "avg_price": summary.avg_price,
                    "price": summary.price,
                    "trigger_price": summary.trigger_price,
                }
            },
        )