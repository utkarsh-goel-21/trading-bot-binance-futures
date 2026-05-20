from fastapi import APIRouter

from bot.client import BinanceFuturesClient


router = APIRouter(prefix="/account", tags=["Account"])


@router.get("/balance")
def get_balance():
    with BinanceFuturesClient() as client:
        response = client.get_account_balance()

    return {
        "success": True,
        "data": response,
    }