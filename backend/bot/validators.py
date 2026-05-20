from decimal import Decimal, InvalidOperation
from typing import Any

from pydantic import ValidationError as PydanticValidationError

from bot.exceptions import ValidationError
from bot.schemas import (
    BinanceAlgoOrderPayload,
    BinanceOrderPayload,
    BinanceOrderType,
    OCORequest,
    OrderRequest,
    OrderType,
    GridRequest,
    TWAPRequest,
)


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


def _format_pydantic_errors(exc: PydanticValidationError) -> str:
    messages = []

    for error in exc.errors():
        location = ".".join(str(item) for item in error.get("loc", []))
        message = error.get("msg", "Invalid value")

        if location:
            messages.append(f"{location}: {message}")
        else:
            messages.append(message)

    return "; ".join(messages)


def validate_order_request(data: dict[str, Any]) -> OrderRequest:
    """
    Validate raw CLI/API/UI order input and return a clean OrderRequest.
    """
    try:
        return OrderRequest.model_validate(data)
    except PydanticValidationError as exc:
        raise ValidationError(_format_pydantic_errors(exc)) from exc


def validate_oco_request(data: dict[str, Any]) -> OCORequest:
    """
    Validate raw CLI/API/UI synthetic OCO input.
    """
    try:
        return OCORequest.model_validate(data)
    except PydanticValidationError as exc:
        raise ValidationError(_format_pydantic_errors(exc)) from exc
    
def validate_twap_request(data: dict[str, Any]) -> TWAPRequest:
    """
    Validate raw CLI/API/UI TWAP strategy input.
    """
    try:
        return TWAPRequest.model_validate(data)
    except PydanticValidationError as exc:
        raise ValidationError(_format_pydantic_errors(exc)) from exc


def validate_grid_request(data: dict[str, Any]) -> GridRequest:
    """
    Validate raw CLI/API/UI Grid strategy input.
    """
    try:
        return GridRequest.model_validate(data)
    except PydanticValidationError as exc:
        raise ValidationError(_format_pydantic_errors(exc)) from exc


def build_binance_order_payload(order: OrderRequest) -> BinanceOrderPayload:
    """
    Convert app-level MARKET/LIMIT order request into Binance /fapi/v1/order payload.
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

    raise ValidationError(
        f"{order.order_type} is not a normal order. Use algo order payload builder instead."
    )


def build_binance_algo_order_payload(order: OrderRequest) -> BinanceAlgoOrderPayload:
    """
    Convert app-level STOP_LIMIT order into Binance /fapi/v1/algoOrder payload.
    """

    if order.order_type != OrderType.STOP_LIMIT:
        raise ValidationError(f"{order.order_type} is not an algo order.")

    if order.price is None:
        raise ValidationError("STOP_LIMIT order requires price.")

    if order.stop_price is None:
        raise ValidationError("STOP_LIMIT order requires stop_price.")

    return BinanceAlgoOrderPayload(
        symbol=order.symbol,
        side=order.side,
        type=BinanceOrderType.STOP,
        quantity=order.quantity,
        price=order.price,
        triggerPrice=order.stop_price,
        timeInForce=order.time_in_force,
        workingType=order.working_type,
        reduceOnly=order.reduce_only or None,
        clientAlgoId=order.client_order_id,
    )


def summarize_binance_order_response(response: dict[str, Any]) -> dict[str, Any]:
    """
    Extract important order response fields for clean CLI/UI output.

    Handles both:
    - normal /fapi/v1/order response
    - algo /fapi/v1/algoOrder response
    """
    return {
        "order_id": response.get("orderId") or response.get("order_id"),
        "algo_id": response.get("algoId") or response.get("algo_id"),
        "client_order_id": response.get("clientOrderId") or response.get("client_order_id"),
        "client_algo_id": response.get("clientAlgoId") or response.get("client_algo_id"),
        "symbol": response.get("symbol"),
        "status": response.get("status") or response.get("algoStatus"),
        "order_type": response.get("type") or response.get("orderType") or response.get("origType"),
        "executed_qty": response.get("executedQty") or response.get("executed_qty"),
        "avg_price": response.get("avgPrice") or response.get("avg_price"),
        "price": response.get("price"),
        "trigger_price": response.get("triggerPrice") or response.get("stopPrice"),
        "raw_response": response,
    }