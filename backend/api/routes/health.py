from fastapi import APIRouter

from bot.client import BinanceFuturesClient
from bot.config import get_settings


router = APIRouter(prefix="/health", tags=["Health"])


@router.get("")
def health_check():
    settings = get_settings()

    return {
        "success": True,
        "status": "ok",
        "testnet_mode": settings.testnet_mode,
        "base_url": settings.binance_futures_base_url,
    }


@router.get("/binance")
def binance_health_check():
    with BinanceFuturesClient() as client:
        ping_response = client.ping()
        server_time = client.get_server_time()

    return {
        "success": True,
        "message": "Connected to Binance Futures Testnet.",
        "ping": ping_response,
        "server_time": server_time,
    }