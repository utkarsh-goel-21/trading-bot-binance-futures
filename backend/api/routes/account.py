from pydantic import BaseModel, Field
from fastapi import APIRouter

from bot.client import BinanceFuturesClient
from bot.trading_settings import TradingSettingsService


router = APIRouter(prefix="/account", tags=["Account"])


class LeverageBody(BaseModel):
    symbol: str = Field(..., examples=["BTCUSDT"])
    leverage: int = Field(..., ge=1, le=125, examples=[5])


class MarginTypeBody(BaseModel):
    symbol: str = Field(..., examples=["BTCUSDT"])
    margin_type: str = Field(..., examples=["CROSSED"])


class TradingSettingsBody(BaseModel):
    symbol: str = Field(..., examples=["BTCUSDT"])
    margin_type: str = Field(..., examples=["CROSSED"])
    leverage: int = Field(..., ge=1, le=125, examples=[5])

class CleanupSymbolBody(BaseModel):
    symbol: str = Field(..., examples=["BTCUSDT"])


@router.get("/balance")
def get_balance():
    with BinanceFuturesClient() as client:
        response = client.get_account_balance()

    return {
        "success": True,
        "data": response,
    }


@router.post("/leverage")
def change_leverage(body: LeverageBody):
    service = TradingSettingsService()

    response = service.change_leverage(
        symbol=body.symbol,
        leverage=body.leverage,
    )

    return {
        "success": True,
        "message": "Leverage updated.",
        "data": response,
    }


@router.post("/margin-type")
def change_margin_type(body: MarginTypeBody):
    service = TradingSettingsService()

    response = service.change_margin_type(
        symbol=body.symbol,
        margin_type=body.margin_type,
    )

    return {
        "success": True,
        "message": "Margin type updated.",
        "data": response,
    }


@router.post("/trading-settings")
def apply_trading_settings(body: TradingSettingsBody):
    service = TradingSettingsService()

    response = service.apply_settings(
        symbol=body.symbol,
        margin_type=body.margin_type,
        leverage=body.leverage,
    )

    return {
        "success": True,
        "message": "Trading settings applied.",
        "data": response,
    }
@router.post("/cleanup-symbol")
def cleanup_symbol_orders(body: CleanupSymbolBody):
    service = TradingSettingsService()

    response = service.cleanup_symbol_orders(symbol=body.symbol)

    return {
        "success": True,
        "message": "Open regular and algo orders cancelled for symbol.",
        "data": response,
    }