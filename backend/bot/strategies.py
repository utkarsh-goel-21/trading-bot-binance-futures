import time
from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal, ROUND_DOWN
from typing import Any
from uuid import uuid4

from bot.exceptions import OrderPlacementError, ValidationError
from bot.logging_config import get_logger
from bot.orders import OrderService
from bot.schemas import (
    BinanceAlgoOrderPayload,
    BinanceOrderType,
    GridMode,
    GridResponseSummary,
    OCOResponseSummary,
    OrderResponseSummary,
    OrderType,
    TWAPResponseSummary,
)
from bot.validators import (
    validate_grid_request,
    validate_oco_request,
    validate_twap_request,
)


@dataclass(frozen=True)
class SymbolRules:
    tick_size: Decimal
    step_size: Decimal


def floor_to_step(value: Decimal, step: Decimal) -> Decimal:
    """
    Floor a Decimal value to the nearest valid Binance step/tick size.
    """
    return (value / step).to_integral_value(rounding=ROUND_DOWN) * step


def decimal_to_str(value: Decimal) -> str:
    """
    Convert Decimal to normal string without scientific notation.
    """
    return format(value.normalize(), "f")


class StrategyHelperMixin:
    order_service: OrderService

    def _get_current_price(self, symbol: str) -> Decimal:
        ticker = self.order_service.client.public_request(
            method="GET",
            endpoint="/fapi/v1/ticker/price",
            params={"symbol": symbol},
        )
        return Decimal(str(ticker["price"]))

    def _get_symbol_rules(self, symbol: str) -> SymbolRules:
        exchange_info = self.order_service.client.get_exchange_info()

        symbol_info = next(
            item for item in exchange_info["symbols"]
            if item["symbol"] == symbol
        )

        price_filter = next(
            item for item in symbol_info["filters"]
            if item["filterType"] == "PRICE_FILTER"
        )

        lot_size_filter = next(
            item for item in symbol_info["filters"]
            if item["filterType"] == "LOT_SIZE"
        )

        return SymbolRules(
            tick_size=Decimal(price_filter["tickSize"]),
            step_size=Decimal(lot_size_filter["stepSize"]),
        )

    @staticmethod
    def _generate_strategy_id(prefix: str) -> str:
        timestamp = datetime.now(timezone.utc).strftime("%H%M%S")
        short_id = uuid4().hex[:6]
        return f"{prefix}-{timestamp}-{short_id}"


class SyntheticOCOService(StrategyHelperMixin):
    """
    Synthetic OCO workflow for Binance Futures.

    Binance Futures does not provide native Spot-style OCO here.
    This service places two linked conditional algo orders:
    - STOP leg
    - TAKE_PROFIT leg
    """

    def __init__(self, order_service: OrderService | None = None):
        self.order_service = order_service or OrderService()
        self.logger = get_logger("trading_bot.strategies.oco")

    def place_oco(self, data: dict[str, Any]) -> OCOResponseSummary:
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
                "quantity": decimal_to_str(request.quantity),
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
        return self.order_service.cancel_algo_order(client_algo_id=client_algo_id)

    def query_oco_leg(self, client_algo_id: str) -> dict[str, Any]:
        return self.order_service.query_algo_order(client_algo_id=client_algo_id)

    @staticmethod
    def _generate_group_id() -> str:
        return f"oco-{uuid4().hex[:12]}"

    @staticmethod
    def _build_client_algo_id(group_id: str, leg: str) -> str:
        return f"{group_id}-{leg}"[:36]


class TWAPStrategyService(StrategyHelperMixin):
    """
    Local TWAP strategy.

    Splits one large intended order into multiple smaller child orders.
    """

    def __init__(self, order_service: OrderService | None = None):
        self.order_service = order_service or OrderService()
        self.logger = get_logger("trading_bot.strategies.twap")

    def place_twap(self, data: dict[str, Any]) -> TWAPResponseSummary:
        request = validate_twap_request(data)

        strategy_id = self._generate_strategy_id("twap")
        rules = self._get_symbol_rules(request.symbol)

        total_quantity = floor_to_step(request.total_quantity, rules.step_size)

        if total_quantity <= 0:
            raise ValidationError("Total quantity is too small for symbol step size.")

        order_summaries: list[OrderResponseSummary] = []
        remaining_quantity = total_quantity

        self.logger.info(
            "Starting TWAP strategy",
            extra={
                "extra_data": {
                    "strategy_id": strategy_id,
                    "symbol": request.symbol,
                    "side": request.side,
                    "total_quantity": decimal_to_str(total_quantity),
                    "slices": request.slices,
                    "interval_seconds": request.interval_seconds,
                    "order_type": request.order_type,
                }
            },
        )

        for index in range(request.slices):
            remaining_slices = request.slices - index

            if index == request.slices - 1:
                child_quantity = floor_to_step(remaining_quantity, rules.step_size)
            else:
                child_quantity = floor_to_step(
                    remaining_quantity / Decimal(remaining_slices),
                    rules.step_size,
                )

            if child_quantity <= 0:
                continue

            order_data: dict[str, Any] = {
                "symbol": request.symbol,
                "side": request.side,
                "type": request.order_type,
                "quantity": decimal_to_str(child_quantity),
            }

            if request.order_type == OrderType.LIMIT:
                if request.limit_price is None:
                    raise ValidationError("TWAP LIMIT strategy requires limit_price.")

                limit_price = floor_to_step(request.limit_price, rules.tick_size)

                order_data["price"] = decimal_to_str(limit_price)
                order_data["time_in_force"] = request.time_in_force

            self.logger.info(
                "Placing TWAP child order",
                extra={
                    "extra_data": {
                        "strategy_id": strategy_id,
                        "slice": index + 1,
                        "order_data": order_data,
                    }
                },
            )

            summary = self.order_service.place_order(order_data)
            order_summaries.append(summary)

            remaining_quantity -= child_quantity

            if index < request.slices - 1 and request.interval_seconds > 0:
                time.sleep(request.interval_seconds)

        raw_response = {
            "strategy_id": strategy_id,
            "placed_at": datetime.now(timezone.utc).isoformat(),
            "orders": [summary.raw_response for summary in order_summaries],
        }

        response = TWAPResponseSummary.model_validate(
            {
                "strategy_id": strategy_id,
                "symbol": request.symbol,
                "side": request.side,
                "total_quantity": decimal_to_str(total_quantity),
                "slices_requested": request.slices,
                "slices_placed": len(order_summaries),
                "interval_seconds": request.interval_seconds,
                "order_summaries": order_summaries,
                "raw_response": raw_response,
            }
        )

        self.logger.info(
            "TWAP strategy completed",
            extra={
                "extra_data": {
                    "strategy_id": strategy_id,
                    "slices_placed": response.slices_placed,
                }
            },
        )

        return response


class GridStrategyService(StrategyHelperMixin):
    """
    Local grid strategy.

    Places limit BUY orders below current price and/or limit SELL orders above current price.
    """

    def __init__(self, order_service: OrderService | None = None):
        self.order_service = order_service or OrderService()
        self.logger = get_logger("trading_bot.strategies.grid")

    def place_grid(self, data: dict[str, Any]) -> GridResponseSummary:
        request = validate_grid_request(data)

        strategy_id = self._generate_strategy_id("grid")
        current_price = self._get_current_price(request.symbol)
        rules = self._get_symbol_rules(request.symbol)

        lower_price = floor_to_step(request.lower_price, rules.tick_size)
        upper_price = floor_to_step(request.upper_price, rules.tick_size)
        quantity = floor_to_step(request.quantity_per_order, rules.step_size)

        if lower_price >= upper_price:
            raise ValidationError("Rounded lower_price must remain below upper_price.")

        if quantity <= 0:
            raise ValidationError("quantity_per_order is too small for symbol step size.")

        interval = (upper_price - lower_price) / Decimal(request.grids - 1)

        planned_prices: list[Decimal] = []
        seen_prices: set[Decimal] = set()

        for index in range(request.grids):
            raw_price = lower_price + (interval * Decimal(index))
            price = floor_to_step(raw_price, rules.tick_size)

            if price <= 0 or price in seen_prices:
                continue

            planned_prices.append(price)
            seen_prices.add(price)

        order_summaries: list[OrderResponseSummary] = []

        self.logger.info(
            "Starting Grid strategy",
            extra={
                "extra_data": {
                    "strategy_id": strategy_id,
                    "symbol": request.symbol,
                    "current_price": decimal_to_str(current_price),
                    "lower_price": decimal_to_str(lower_price),
                    "upper_price": decimal_to_str(upper_price),
                    "grids": request.grids,
                    "quantity_per_order": decimal_to_str(quantity),
                    "mode": request.mode,
                }
            },
        )

        for price in planned_prices:
            side = None

            if price < current_price and request.mode in {GridMode.NEUTRAL, GridMode.BUY_ONLY}:
                side = "BUY"

            if price > current_price and request.mode in {GridMode.NEUTRAL, GridMode.SELL_ONLY}:
                side = "SELL"

            if side is None:
                continue

            order_data = {
                "symbol": request.symbol,
                "side": side,
                "type": "LIMIT",
                "quantity": decimal_to_str(quantity),
                "price": decimal_to_str(price),
                "time_in_force": request.time_in_force,
            }

            self.logger.info(
                "Placing Grid limit order",
                extra={
                    "extra_data": {
                        "strategy_id": strategy_id,
                        "order_data": order_data,
                    }
                },
            )

            summary = self.order_service.place_order(order_data)
            order_summaries.append(summary)

        if not order_summaries:
            raise OrderPlacementError(
                "Grid created no orders. Expand the range or change mode."
            )

        raw_response = {
            "strategy_id": strategy_id,
            "placed_at": datetime.now(timezone.utc).isoformat(),
            "current_price": decimal_to_str(current_price),
            "orders": [summary.raw_response for summary in order_summaries],
        }

        response = GridResponseSummary.model_validate(
            {
                "strategy_id": strategy_id,
                "symbol": request.symbol,
                "current_price": decimal_to_str(current_price),
                "lower_price": decimal_to_str(lower_price),
                "upper_price": decimal_to_str(upper_price),
                "grids_requested": request.grids,
                "orders_placed": len(order_summaries),
                "order_summaries": order_summaries,
                "raw_response": raw_response,
            }
        )

        self.logger.info(
            "Grid strategy completed",
            extra={
                "extra_data": {
                    "strategy_id": strategy_id,
                    "orders_placed": response.orders_placed,
                }
            },
        )

        return response