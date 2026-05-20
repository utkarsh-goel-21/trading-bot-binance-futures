from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from bot.exceptions import (
    BinanceAPIError,
    ConfigError,
    NetworkError,
    OrderPlacementError,
    TradingBotError,
    ValidationError,
)
from bot.logging_config import setup_logging

from api.routes import account, health, logs, orders, strategies


setup_logging()


app = FastAPI(
    title="Binance Futures Testnet Trading Bot API",
    description=(
        "Professional API layer for controlling a Binance USD-M Futures "
        "Testnet trading bot through CLI, REST API, and frontend UI."
    ),
    version="0.1.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ValidationError)
async def validation_exception_handler(request: Request, exc: ValidationError):
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "error_type": "validation_error",
            "message": str(exc),
        },
    )


@app.exception_handler(ConfigError)
async def config_exception_handler(request: Request, exc: ConfigError):
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error_type": "config_error",
            "message": str(exc),
        },
    )


@app.exception_handler(OrderPlacementError)
async def order_exception_handler(request: Request, exc: OrderPlacementError):
    return JSONResponse(
        status_code=400,
        content={
            "success": False,
            "error_type": "order_placement_error",
            "message": str(exc),
        },
    )


@app.exception_handler(BinanceAPIError)
async def binance_exception_handler(request: Request, exc: BinanceAPIError):
    return JSONResponse(
        status_code=exc.status_code or 400,
        content={
            "success": False,
            "error_type": "binance_api_error",
            "message": str(exc),
            "binance_response": exc.response,
        },
    )


@app.exception_handler(NetworkError)
async def network_exception_handler(request: Request, exc: NetworkError):
    return JSONResponse(
        status_code=503,
        content={
            "success": False,
            "error_type": "network_error",
            "message": str(exc),
        },
    )


@app.exception_handler(TradingBotError)
async def trading_bot_exception_handler(request: Request, exc: TradingBotError):
    return JSONResponse(
        status_code=400,
        content={
            "success": False,
            "error_type": "trading_bot_error",
            "message": str(exc),
        },
    )


@app.get("/")
def root():
    return {
        "success": True,
        "message": "Binance Futures Testnet Trading Bot API is running.",
        "docs": "/docs",
        "health": "/health",
    }


app.include_router(health.router)
app.include_router(account.router)
app.include_router(orders.router)
app.include_router(strategies.router)
app.include_router(logs.router)