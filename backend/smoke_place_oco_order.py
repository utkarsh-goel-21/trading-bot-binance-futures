from datetime import datetime, timezone
from decimal import Decimal, ROUND_DOWN

from bot.client import BinanceFuturesClient
from bot.logging_config import setup_logging
from bot.strategies import SyntheticOCOService


def floor_to_step(value: Decimal, step: Decimal) -> Decimal:
    """
    Floor a Decimal value to the nearest valid Binance step/tick size.
    Example:
    value=85168.48, tick=0.10 -> 85168.40
    """
    return (value / step).to_integral_value(rounding=ROUND_DOWN) * step


def decimal_to_str(value: Decimal) -> str:
    """
    Convert Decimal to normal string without scientific notation.
    """
    return format(value.normalize(), "f")


def get_symbol_filters(client: BinanceFuturesClient, symbol: str) -> tuple[Decimal, Decimal]:
    """
    Get price tick size and quantity step size from Binance exchangeInfo.
    """
    exchange_info = client.get_exchange_info()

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

    tick_size = Decimal(price_filter["tickSize"])
    step_size = Decimal(lot_size_filter["stepSize"])

    return tick_size, step_size


def main() -> None:
    setup_logging()

    symbol = "BTCUSDT"

    client = BinanceFuturesClient()

    ticker = client.public_request(
        method="GET",
        endpoint="/fapi/v1/ticker/price",
        params={"symbol": symbol},
    )

    current_price = Decimal(str(ticker["price"]))
    tick_size, step_size = get_symbol_filters(client, symbol)

    raw_quantity = Decimal("0.006")
    quantity = floor_to_step(raw_quantity, step_size)

    stop_price = floor_to_step(current_price * Decimal("0.90"), tick_size)
    stop_limit_price = floor_to_step(stop_price * Decimal("0.999"), tick_size)

    take_profit_price = floor_to_step(current_price * Decimal("1.10"), tick_size)
    take_profit_limit_price = floor_to_step(take_profit_price * Decimal("0.999"), tick_size)

    group_id = "oco-" + datetime.now(timezone.utc).strftime("%H%M%S")

    print(f"Current {symbol} testnet price: {decimal_to_str(current_price)}")
    print(f"Tick size: {decimal_to_str(tick_size)}")
    print(f"Step size: {decimal_to_str(step_size)}")
    print(f"Quantity: {decimal_to_str(quantity)}")
    print(f"Stop trigger: {decimal_to_str(stop_price)}")
    print(f"Stop limit price: {decimal_to_str(stop_limit_price)}")
    print(f"Take profit trigger: {decimal_to_str(take_profit_price)}")
    print(f"Take profit limit price: {decimal_to_str(take_profit_limit_price)}")
    print(f"Group ID: {group_id}")

    service = SyntheticOCOService()

    oco = {
        "symbol": symbol,
        "side": "SELL",
        "quantity": decimal_to_str(quantity),

        "stop_price": decimal_to_str(stop_price),
        "stop_limit_price": decimal_to_str(stop_limit_price),

        "take_profit_price": decimal_to_str(take_profit_price),
        "take_profit_limit_price": decimal_to_str(take_profit_limit_price),

        "time_in_force": "GTC",
        "working_type": "CONTRACT_PRICE",
        "reduce_only": False,
        "group_id": group_id,
    }

    summary = service.place_oco(oco)

    print("\nSynthetic OCO placed successfully")
    print(f"Group ID: {summary.group_id}")
    print(f"Symbol: {summary.symbol}")
    print(f"Side: {summary.side}")
    print(f"Quantity: {summary.quantity}")

    print("\nStop-loss leg:")
    print(f"Algo ID: {summary.stop_loss_leg.algo_id}")
    print(f"Client Algo ID: {summary.stop_loss_leg.client_algo_id}")
    print(f"Status: {summary.stop_loss_leg.status}")
    print(f"Type: {summary.stop_loss_leg.order_type}")
    print(f"Price: {summary.stop_loss_leg.price}")
    print(f"Trigger Price: {summary.stop_loss_leg.trigger_price}")

    print("\nTake-profit leg:")
    print(f"Algo ID: {summary.take_profit_leg.algo_id}")
    print(f"Client Algo ID: {summary.take_profit_leg.client_algo_id}")
    print(f"Status: {summary.take_profit_leg.status}")
    print(f"Type: {summary.take_profit_leg.order_type}")
    print(f"Price: {summary.take_profit_leg.price}")
    print(f"Trigger Price: {summary.take_profit_leg.trigger_price}")

    print("\nImportant:")
    print("This is synthetic OCO. If one leg triggers, cancel the other leg from the app.")


if __name__ == "__main__":
    main()