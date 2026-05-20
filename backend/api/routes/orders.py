from pydantic import BaseModel, Field
from fastapi import APIRouter

from bot.orders import OrderService


router = APIRouter(prefix="/orders", tags=["Orders"])


class MarketOrderBody(BaseModel):
    symbol: str = Field(..., examples=["BTCUSDT"])
    side: str = Field(..., examples=["BUY"])
    quantity: str = Field(..., examples=["0.001"])
    reduce_only: bool = False
    client_order_id: str | None = None


class LimitOrderBody(BaseModel):
    symbol: str = Field(..., examples=["BTCUSDT"])
    side: str = Field(..., examples=["BUY"])
    quantity: str = Field(..., examples=["0.006"])
    price: str = Field(..., examples=["10000"])
    time_in_force: str = "GTC"
    reduce_only: bool = False
    client_order_id: str | None = None


class StopLimitOrderBody(BaseModel):
    symbol: str = Field(..., examples=["BTCUSDT"])
    side: str = Field(..., examples=["BUY"])
    quantity: str = Field(..., examples=["0.006"])
    stop_price: str = Field(..., examples=["120000"])
    price: str = Field(..., examples=["120100"])
    time_in_force: str = "GTC"
    working_type: str = "CONTRACT_PRICE"
    reduce_only: bool = False
    client_order_id: str | None = None


class AlgoIdentifierBody(BaseModel):
    algo_id: int | None = None
    client_algo_id: str | None = None


@router.post("/market")
def place_market_order(body: MarketOrderBody):
    service = OrderService()

    summary = service.place_order(
        {
            "symbol": body.symbol,
            "side": body.side,
            "type": "MARKET",
            "quantity": body.quantity,
            "reduce_only": body.reduce_only,
            "client_order_id": body.client_order_id,
        }
    )

    return {
        "success": True,
        "message": "Market order submitted.",
        "data": summary.model_dump(mode="json"),
    }


@router.post("/limit")
def place_limit_order(body: LimitOrderBody):
    service = OrderService()

    summary = service.place_order(
        {
            "symbol": body.symbol,
            "side": body.side,
            "type": "LIMIT",
            "quantity": body.quantity,
            "price": body.price,
            "time_in_force": body.time_in_force,
            "reduce_only": body.reduce_only,
            "client_order_id": body.client_order_id,
        }
    )

    return {
        "success": True,
        "message": "Limit order submitted.",
        "data": summary.model_dump(mode="json"),
    }


@router.post("/stop-limit")
def place_stop_limit_order(body: StopLimitOrderBody):
    service = OrderService()

    summary = service.place_order(
        {
            "symbol": body.symbol,
            "side": body.side,
            "type": "STOP_LIMIT",
            "quantity": body.quantity,
            "stop_price": body.stop_price,
            "price": body.price,
            "time_in_force": body.time_in_force,
            "working_type": body.working_type,
            "reduce_only": body.reduce_only,
            "client_order_id": body.client_order_id,
        }
    )

    return {
        "success": True,
        "message": "Stop-limit order submitted.",
        "data": summary.model_dump(mode="json"),
    }


@router.delete("/algo")
def cancel_algo_order(body: AlgoIdentifierBody):
    service = OrderService()

    response = service.cancel_algo_order(
        algo_id=body.algo_id,
        client_algo_id=body.client_algo_id,
    )

    return {
        "success": True,
        "message": "Algo order cancelled.",
        "data": response,
    }


@router.post("/algo/query")
def query_algo_order(body: AlgoIdentifierBody):
    service = OrderService()

    response = service.query_algo_order(
        algo_id=body.algo_id,
        client_algo_id=body.client_algo_id,
    )

    return {
        "success": True,
        "data": response,
    }