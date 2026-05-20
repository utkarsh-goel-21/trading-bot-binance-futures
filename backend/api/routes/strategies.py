from pydantic import BaseModel, Field
from fastapi import APIRouter

from bot.strategies import GridStrategyService, SyntheticOCOService, TWAPStrategyService


router = APIRouter(prefix="/strategies", tags=["Strategies"])


class OCOBody(BaseModel):
    symbol: str = Field(..., examples=["BTCUSDT"])
    side: str = Field(..., examples=["SELL"])
    quantity: str = Field(..., examples=["0.006"])

    stop_price: str = Field(..., examples=["69752.9"])
    stop_limit_price: str = Field(..., examples=["69683.1"])

    take_profit_price: str = Field(..., examples=["85253.6"])
    take_profit_limit_price: str = Field(..., examples=["85168.3"])

    time_in_force: str = "GTC"
    working_type: str = "CONTRACT_PRICE"
    reduce_only: bool = False
    group_id: str | None = None


class TWAPBody(BaseModel):
    symbol: str = Field(..., examples=["BTCUSDT"])
    side: str = Field(..., examples=["BUY"])
    total_quantity: str = Field(..., examples=["0.003"])
    slices: int = Field(..., examples=[3])
    interval_seconds: float = 1.0
    order_type: str = "MARKET"
    limit_price: str | None = None
    time_in_force: str = "GTC"


class GridBody(BaseModel):
    symbol: str = Field(..., examples=["BTCUSDT"])
    lower_price: str = Field(..., examples=["75100"])
    upper_price: str = Field(..., examples=["79800"])
    grids: int = Field(..., examples=[6])
    quantity_per_order: str = Field(..., examples=["0.001"])
    mode: str = "NEUTRAL"
    time_in_force: str = "GTC"


@router.post("/oco")
def place_oco(body: OCOBody):
    service = SyntheticOCOService()

    summary = service.place_oco(
        {
            "symbol": body.symbol,
            "side": body.side,
            "quantity": body.quantity,
            "stop_price": body.stop_price,
            "stop_limit_price": body.stop_limit_price,
            "take_profit_price": body.take_profit_price,
            "take_profit_limit_price": body.take_profit_limit_price,
            "time_in_force": body.time_in_force,
            "working_type": body.working_type,
            "reduce_only": body.reduce_only,
            "group_id": body.group_id,
        }
    )

    return {
        "success": True,
        "message": "Synthetic OCO submitted.",
        "data": summary.model_dump(mode="json"),
    }


@router.post("/twap")
def place_twap(body: TWAPBody):
    service = TWAPStrategyService()

    summary = service.place_twap(
        {
            "symbol": body.symbol,
            "side": body.side,
            "total_quantity": body.total_quantity,
            "slices": body.slices,
            "interval_seconds": body.interval_seconds,
            "order_type": body.order_type,
            "limit_price": body.limit_price,
            "time_in_force": body.time_in_force,
        }
    )

    return {
        "success": True,
        "message": "TWAP strategy completed.",
        "data": summary.model_dump(mode="json"),
    }


@router.post("/grid")
def place_grid(body: GridBody):
    service = GridStrategyService()

    summary = service.place_grid(
        {
            "symbol": body.symbol,
            "lower_price": body.lower_price,
            "upper_price": body.upper_price,
            "grids": body.grids,
            "quantity_per_order": body.quantity_per_order,
            "mode": body.mode,
            "time_in_force": body.time_in_force,
        }
    )

    return {
        "success": True,
        "message": "Grid strategy completed.",
        "data": summary.model_dump(mode="json"),
    }