from decimal import Decimal
from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class OrderSide(str, Enum):
    BUY = "BUY"
    SELL = "SELL"


class OrderType(str, Enum):
    MARKET = "MARKET"
    LIMIT = "LIMIT"
    STOP_LIMIT = "STOP_LIMIT"


class BinanceOrderType(str, Enum):
    MARKET = "MARKET"
    LIMIT = "LIMIT"
    STOP = "STOP"
    TAKE_PROFIT = "TAKE_PROFIT"


class AlgoType(str, Enum):
    CONDITIONAL = "CONDITIONAL"


class TimeInForce(str, Enum):
    GTC = "GTC"
    IOC = "IOC"
    FOK = "FOK"


class WorkingType(str, Enum):
    MARK_PRICE = "MARK_PRICE"
    CONTRACT_PRICE = "CONTRACT_PRICE"

class GridMode(str, Enum):
    NEUTRAL = "NEUTRAL"
    BUY_ONLY = "BUY_ONLY"
    SELL_ONLY = "SELL_ONLY"


def normalize_futures_symbol(value: str) -> str:
    value = value.strip().upper()

    if not value:
        raise ValueError("Symbol is required.")

    if "/" in value or "-" in value or " " in value:
        raise ValueError("Symbol must use Binance format like BTCUSDT, not BTC/USDT.")

    if not value.endswith("USDT"):
        raise ValueError("Only USDT-M futures symbols are supported, for example BTCUSDT.")

    if len(value) < 6 or len(value) > 20:
        raise ValueError("Symbol length looks invalid.")

    return value


def parse_positive_decimal_value(value: Any) -> Decimal | None:
    if value is None or value == "":
        return None

    try:
        decimal_value = Decimal(str(value))
    except Exception as exc:
        raise ValueError("Value must be a valid number.") from exc

    if decimal_value <= 0:
        raise ValueError("Value must be greater than zero.")

    return decimal_value


class OrderRequest(BaseModel):
    """
    User-facing single order request.

    STOP_LIMIT is our app-level name.
    It maps to Binance conditional algo order:
    algoType=CONDITIONAL, type=STOP.
    """

    model_config = ConfigDict(str_strip_whitespace=True, use_enum_values=True)

    symbol: str = Field(..., examples=["BTCUSDT"])
    side: OrderSide
    order_type: OrderType = Field(..., alias="type")
    quantity: Decimal = Field(..., gt=Decimal("0"))
    price: Decimal | None = Field(default=None, gt=Decimal("0"))
    stop_price: Decimal | None = Field(default=None, gt=Decimal("0"))
    time_in_force: TimeInForce = TimeInForce.GTC
    working_type: WorkingType = WorkingType.CONTRACT_PRICE
    reduce_only: bool = False
    client_order_id: str | None = None

    @field_validator("symbol")
    @classmethod
    def normalize_symbol(cls, value: str) -> str:
        return normalize_futures_symbol(value)

    @field_validator("quantity", "price", "stop_price", mode="before")
    @classmethod
    def parse_decimal(cls, value: Any) -> Decimal | None:
        return parse_positive_decimal_value(value)

    @field_validator("client_order_id")
    @classmethod
    def validate_client_order_id(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if not value:
            return None

        if len(value) > 36:
            raise ValueError("client_order_id must be 36 characters or fewer.")

        allowed_chars = set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-:.")
        if any(char not in allowed_chars for char in value):
            raise ValueError(
                "client_order_id may only contain letters, numbers, underscore, hyphen, colon, or dot."
            )

        return value

    @model_validator(mode="after")
    def validate_order_rules(self) -> "OrderRequest":
        if self.order_type == OrderType.MARKET:
            if self.price is not None:
                raise ValueError("MARKET order should not include price.")
            if self.stop_price is not None:
                raise ValueError("MARKET order should not include stop_price.")

        if self.order_type == OrderType.LIMIT:
            if self.price is None:
                raise ValueError("LIMIT order requires price.")
            if self.stop_price is not None:
                raise ValueError("LIMIT order should not include stop_price.")

        if self.order_type == OrderType.STOP_LIMIT:
            if self.price is None:
                raise ValueError("STOP_LIMIT order requires price.")
            if self.stop_price is None:
                raise ValueError("STOP_LIMIT order requires stop_price.")

        return self


class OCORequest(BaseModel):
    """
    Synthetic OCO request for Binance Futures.

    This places two conditional algo orders:
    - STOP leg
    - TAKE_PROFIT leg

    It is synthetic/app-level OCO, not native Binance Futures OCO.
    """

    model_config = ConfigDict(str_strip_whitespace=True, use_enum_values=True)

    symbol: str = Field(..., examples=["BTCUSDT"])
    side: OrderSide
    quantity: Decimal = Field(..., gt=Decimal("0"))

    stop_price: Decimal = Field(..., gt=Decimal("0"))
    stop_limit_price: Decimal = Field(..., gt=Decimal("0"))

    take_profit_price: Decimal = Field(..., gt=Decimal("0"))
    take_profit_limit_price: Decimal = Field(..., gt=Decimal("0"))

    time_in_force: TimeInForce = TimeInForce.GTC
    working_type: WorkingType = WorkingType.CONTRACT_PRICE

    reduce_only: bool = False
    group_id: str | None = None

    @field_validator("symbol")
    @classmethod
    def normalize_symbol(cls, value: str) -> str:
        return normalize_futures_symbol(value)

    @field_validator(
        "quantity",
        "stop_price",
        "stop_limit_price",
        "take_profit_price",
        "take_profit_limit_price",
        mode="before",
    )
    @classmethod
    def parse_decimal(cls, value: Any) -> Decimal | None:
        return parse_positive_decimal_value(value)

    @field_validator("group_id")
    @classmethod
    def validate_group_id(cls, value: str | None) -> str | None:
        if value is None:
            return None

        value = value.strip()

        if not value:
            return None

        if len(value) > 20:
            raise ValueError("group_id must be 20 characters or fewer.")

        allowed_chars = set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-")
        if any(char not in allowed_chars for char in value):
            raise ValueError("group_id may only contain letters, numbers, underscore, or hyphen.")

        return value


class BinanceOrderPayload(BaseModel):
    """
    Internal Binance normal order payload for /fapi/v1/order.
    Used for MARKET and LIMIT orders.
    """

    model_config = ConfigDict(use_enum_values=True)

    symbol: str
    side: OrderSide
    type: BinanceOrderType
    quantity: Decimal
    price: Decimal | None = None
    timeInForce: TimeInForce | None = None
    reduceOnly: bool | None = None
    newClientOrderId: str | None = None

    def to_api_params(self) -> dict[str, Any]:
        raw_data = self.model_dump(exclude_none=True)

        params: dict[str, Any] = {}
        for key, value in raw_data.items():
            if isinstance(value, Decimal):
                params[key] = format(value, "f")
            else:
                params[key] = value

        return params


class BinanceAlgoOrderPayload(BaseModel):
    """
    Internal Binance algo order payload for /fapi/v1/algoOrder.
    Used for STOP_LIMIT and synthetic OCO legs.
    """

    model_config = ConfigDict(use_enum_values=True)

    algoType: AlgoType = AlgoType.CONDITIONAL
    symbol: str
    side: OrderSide
    type: BinanceOrderType
    quantity: Decimal
    price: Decimal
    triggerPrice: Decimal
    timeInForce: TimeInForce = TimeInForce.GTC
    workingType: WorkingType = WorkingType.CONTRACT_PRICE
    reduceOnly: bool | None = None
    clientAlgoId: str | None = None

    def to_api_params(self) -> dict[str, Any]:
        raw_data = self.model_dump(exclude_none=True)

        params: dict[str, Any] = {}
        for key, value in raw_data.items():
            if isinstance(value, Decimal):
                params[key] = format(value, "f")
            else:
                params[key] = value

        return params


class OrderResponseSummary(BaseModel):
    """
    Clean response summary for CLI and UI.

    Supports both normal orders and algo/conditional orders.
    """

    order_id: int | None = None
    algo_id: int | None = None
    client_order_id: str | None = None
    client_algo_id: str | None = None
    symbol: str | None = None
    status: str | None = None
    order_type: str | None = None
    executed_qty: str | None = None
    avg_price: str | None = None
    price: str | None = None
    trigger_price: str | None = None
    raw_response: dict[str, Any]


class OCOResponseSummary(BaseModel):
    """
    Clean synthetic OCO response summary.
    """

    group_id: str
    symbol: str
    side: str
    quantity: str
    stop_loss_leg: OrderResponseSummary
    take_profit_leg: OrderResponseSummary
    raw_response: dict[str, Any]

class TWAPRequest(BaseModel):
    """
    Local TWAP strategy request.

    Splits total quantity into multiple child orders over time.
    """

    model_config = ConfigDict(str_strip_whitespace=True, use_enum_values=True)

    symbol: str = Field(..., examples=["BTCUSDT"])
    side: OrderSide
    total_quantity: Decimal = Field(..., gt=Decimal("0"))
    slices: int = Field(..., ge=1, le=20)
    interval_seconds: float = Field(default=1.0, ge=0, le=3600)

    order_type: OrderType = OrderType.MARKET
    limit_price: Decimal | None = Field(default=None, gt=Decimal("0"))

    time_in_force: TimeInForce = TimeInForce.GTC

    @field_validator("symbol")
    @classmethod
    def normalize_symbol(cls, value: str) -> str:
        return normalize_futures_symbol(value)

    @field_validator("total_quantity", "limit_price", mode="before")
    @classmethod
    def parse_decimal(cls, value: Any) -> Decimal | None:
        return parse_positive_decimal_value(value)

    @model_validator(mode="after")
    def validate_twap_rules(self) -> "TWAPRequest":
        if self.order_type == OrderType.STOP_LIMIT:
            raise ValueError("TWAP supports only MARKET or LIMIT child orders.")

        if self.order_type == OrderType.LIMIT and self.limit_price is None:
            raise ValueError("TWAP LIMIT strategy requires limit_price.")

        if self.order_type == OrderType.MARKET and self.limit_price is not None:
            raise ValueError("TWAP MARKET strategy should not include limit_price.")

        return self


class TWAPResponseSummary(BaseModel):
    """
    Clean TWAP strategy response.
    """

    strategy_id: str
    symbol: str
    side: str
    total_quantity: str
    slices_requested: int
    slices_placed: int
    interval_seconds: float
    order_summaries: list[OrderResponseSummary]
    raw_response: dict[str, Any]


class GridRequest(BaseModel):
    """
    Local Grid strategy request.

    Places limit orders at preset intervals inside a price range.
    """

    model_config = ConfigDict(str_strip_whitespace=True, use_enum_values=True)

    symbol: str = Field(..., examples=["BTCUSDT"])
    lower_price: Decimal = Field(..., gt=Decimal("0"))
    upper_price: Decimal = Field(..., gt=Decimal("0"))
    grids: int = Field(..., ge=2, le=20)

    quantity_per_order: Decimal = Field(..., gt=Decimal("0"))
    mode: GridMode = GridMode.NEUTRAL

    time_in_force: TimeInForce = TimeInForce.GTC

    @field_validator("symbol")
    @classmethod
    def normalize_symbol(cls, value: str) -> str:
        return normalize_futures_symbol(value)

    @field_validator("lower_price", "upper_price", "quantity_per_order", mode="before")
    @classmethod
    def parse_decimal(cls, value: Any) -> Decimal | None:
        return parse_positive_decimal_value(value)

    @model_validator(mode="after")
    def validate_grid_rules(self) -> "GridRequest":
        if self.upper_price <= self.lower_price:
            raise ValueError("upper_price must be greater than lower_price.")

        return self


class GridResponseSummary(BaseModel):
    """
    Clean Grid strategy response.
    """

    strategy_id: str
    symbol: str
    current_price: str
    lower_price: str
    upper_price: str
    grids_requested: int
    orders_placed: int
    order_summaries: list[OrderResponseSummary]
    raw_response: dict[str, Any]