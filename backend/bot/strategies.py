from datetime import datetime, timezone
from decimal import Decimal
from typing import Any
from uuid import uuid4

from bot.exceptions import OrderPlacementError
from bot.logging_config import get_logger
from bot.orders import OrderService
from bot.schemas import (
    BinanceAlgoOrderPayload,
    BinanceOrderType,
    OCOResponseSummary,
)
from bot.validators import validate_oco_request


class SyntheticOCOService:
    """
    Synthetic OCO workflow for Binance Futures.

    Binance Futures does not provide native Spot-style OCO here.
    This service places two linked conditional algo orders:
    - STOP leg
    - TAKE_PROFIT leg

    Then we expose helpers to cancel the opposite leg when needed.
    """

    def __init__(self, order_service: OrderService | None = None):
        self.order_service = order_service or OrderService()
        self.logger = get_logger("trading_bot.strategies.oco")

    def place_oco(self, data: dict[str, Any]) -> OCOResponseSummary:
        """
        Place a synthetic OCO pair.

        Both orders are placed as Binance conditional algo orders.
        """
        request = validate_oco_request(data)

        group_id = request.group_id or self._generate_group_id()

        stop_client_algo_id = self._build_client_algo_id(group_id, "SL")
        take_profit_client_algo_id = self._build_client_algo_id(group_id, "TP")

        stop_payload = BinanceAlgoOrderPayload(
            symbol=request.symbol,
            side=request.side,
            type=BinanceOrderType.STOP,
            quantity=request.quantity,
            triggerPrice=request.stop_price,
            price=request.stop_limit_price,
            timeInForce=request.time_in_force,
            workingType=request.working_type,
            reduceOnly=request.reduce_only or None,
            clientAlgoId=stop_client_algo_id,
        )

        take_profit_payload = BinanceAlgoOrderPayload(
            symbol=request.symbol,
            side=request.side,
            type=BinanceOrderType.TAKE_PROFIT,
            quantity=request.quantity,
            triggerPrice=request.take_profit_price,
            price=request.take_profit_limit_price,
            timeInForce=request.time_in_force,
            workingType=request.working_type,
            reduceOnly=request.reduce_only or None,
            clientAlgoId=take_profit_client_algo_id,
        )

        self.logger.info(
            "Placing synthetic OCO pair",
            extra={
                "extra_data": {
                    "group_id": group_id,
                    "symbol": request.symbol,
                    "side": request.side,
                    "quantity": str(request.quantity),
                    "stop_client_algo_id": stop_client_algo_id,
                    "take_profit_client_algo_id": take_profit_client_algo_id,
                }
            },
        )

        stop_summary = None

        try:
            stop_summary = self.order_service.place_algo_order_payload(stop_payload)
            take_profit_summary = self.order_service.place_algo_order_payload(take_profit_payload)

        except Exception as exc:
            self.logger.error(
                "Synthetic OCO placement failed",
                extra={
                    "extra_data": {
                        "group_id": group_id,
                        "stop_placed": stop_summary is not None,
                        "error": str(exc),
                    }
                },
                exc_info=True,
            )

            if stop_summary and stop_summary.client_algo_id:
                self.logger.warning(
                    "Attempting cleanup of already placed stop leg",
                    extra={
                        "extra_data": {
                            "group_id": group_id,
                            "client_algo_id": stop_summary.client_algo_id,
                        }
                    },
                )
                self.order_service.cancel_algo_order(
                    client_algo_id=stop_summary.client_algo_id,
                )

            raise OrderPlacementError(f"Synthetic OCO placement failed: {exc}") from exc

        raw_response = {
            "group_id": group_id,
            "placed_at": datetime.now(timezone.utc).isoformat(),
            "stop_loss_leg": stop_summary.raw_response,
            "take_profit_leg": take_profit_summary.raw_response,
            "note": (
                "Synthetic OCO: if one leg triggers, the application must cancel "
                "the other leg using cancel_oco_leg()."
            ),
        }

        summary = OCOResponseSummary.model_validate(
            {
                "group_id": group_id,
                "symbol": request.symbol,
                "side": request.side,
                "quantity": self._decimal_to_str(request.quantity),
                "stop_loss_leg": stop_summary,
                "take_profit_leg": take_profit_summary,
                "raw_response": raw_response,
            }
        )

        self.logger.info(
            "Synthetic OCO pair placed successfully",
            extra={
                "extra_data": {
                    "group_id": summary.group_id,
                    "stop_algo_id": summary.stop_loss_leg.algo_id,
                    "take_profit_algo_id": summary.take_profit_leg.algo_id,
                    "stop_client_algo_id": summary.stop_loss_leg.client_algo_id,
                    "take_profit_client_algo_id": summary.take_profit_leg.client_algo_id,
                }
            },
        )

        return summary

    def cancel_oco_leg(self, client_algo_id: str) -> dict[str, Any]:
        """
        Cancel one OCO leg by clientAlgoId.
        """
        return self.order_service.cancel_algo_order(client_algo_id=client_algo_id)

    def query_oco_leg(self, client_algo_id: str) -> dict[str, Any]:
        """
        Query one OCO leg by clientAlgoId.
        """
        return self.order_service.query_algo_order(client_algo_id=client_algo_id)

    @staticmethod
    def _generate_group_id() -> str:
        return f"oco-{uuid4().hex[:12]}"

    @staticmethod
    def _build_client_algo_id(group_id: str, leg: str) -> str:
        """
        Binance clientAlgoId supports max 36 chars.
        Keep it compact and readable.
        """
        return f"{group_id}-{leg}"[:36]

    @staticmethod
    def _decimal_to_str(value: Decimal) -> str:
        return format(value, "f")