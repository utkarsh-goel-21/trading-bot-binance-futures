from decimal import Decimal, InvalidOperation
from typing import Any

from pydantic import ValidationError as PydanticValidationError

from bot.exceptions import ValidationError
from bot.schemas import BinanceOrderPayload, BinanceOrderType, OrderRequest, OrderType


def parse_positive_decimal(value: Any, field_name: str) -> Decimal:
    """
    Parse a user input value into a positive Decimal.
    """
    try:
        decimal_value = Decimal(str(value))
    except (InvalidOperation, ValueError) as exc:
        raise ValidationError(f"{field_name} must be a valid number.") from exc

    if decimal_value <= 0:
        raise ValidationError(f"{field_name} must be greater than zero.")

    return decimal_value


def validate_order_request(data: dict[str, Any]) -> OrderRequest:
    """
    Validate raw CLI/API/UI order input and return a clean OrderRequest.
    """
    try:
        return OrderRequest.model_validate(data)
    except PydanticValidationError as exc:
        messages = []

        for error in exc.errors():
            location = ".".join(str(item) for item in error.get("loc", []))
            message = error.get("msg", "Invalid value")

            if location:
                messages.append(f"{location}: {message}")
            else:
                messages.append(message)

        raise ValidationError("; ".join(messages)) from exc


def build_binance_order_payload(order: OrderRequest) -> BinanceOrderPayload:
    """
    Convert app-level order request into Binance-compatible payload.

    Mapping:
    - MARKET -> MARKET
    - LIMIT -> LIMIT
    - STOP_LIMIT -> STOP

    STOP_LIMIT will be submitted later through Binance's conditional order endpoint.
    """
    if order.order_type == OrderType.MARKET:
        return BinanceOrderPayload(
            symbol=order.symbol,
            side=order.side,
            type=BinanceOrderType.MARKET,
            quantity=order.quantity,
            reduceOnly=order.reduce_only or None,
            newClientOrderId=order.client_order_id,
        )

    if order.order_type == OrderType.LIMIT:
        return BinanceOrderPayload(
            symbol=order.symbol,
            side=order.side,
            type=BinanceOrderType.LIMIT,
            quantity=order.quantity,
            price=order.price,
            timeInForce=order.time_in_force,
            reduceOnly=order.reduce_only or None,
            newClientOrderId=order.client_order_id,
        )

    if order.order_type == OrderType.STOP_LIMIT:
        return BinanceOrderPayload(
            symbol=order.symbol,
            side=order.side,
            type=BinanceOrderType.STOP,
            quantity=order.quantity,
            price=order.price,
            stopPrice=order.stop_price,
            timeInForce=order.time_in_force,
            workingType=order.working_type,
            reduceOnly=order.reduce_only or None,
            newClientOrderId=order.client_order_id,
        )

    raise ValidationError(f"Unsupported order type: {order.order_type}")


def validate_and_build_payload(data: dict[str, Any]) -> BinanceOrderPayload:
    """
    One-step helper for CLI/API/UI.
    """
    order = validate_order_request(data)
    return build_binance_order_payload(order)


def summarize_binance_order_response(response: dict[str, Any]) -> dict[str, Any]:
    """
    Extract important order response fields for clean CLI/UI output.
    """
    return {
        "order_id": response.get("orderId") or response.get("order_id"),
        "client_order_id": response.get("clientOrderId") or response.get("client_order_id"),
        "symbol": response.get("symbol"),
        "status": response.get("status"),
        "executed_qty": response.get("executedQty") or response.get("executed_qty"),
        "avg_price": response.get("avgPrice") or response.get("avg_price"),
        "raw_response": response,
    }