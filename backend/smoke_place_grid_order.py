from decimal import Decimal

from bot.client import BinanceFuturesClient
from bot.logging_config import setup_logging
from bot.strategies import GridStrategyService, decimal_to_str, floor_to_step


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

    lower_price = floor_to_step(current_price * Decimal("0.97"), Decimal("0.1"))
    upper_price = floor_to_step(current_price * Decimal("1.03"), Decimal("0.1"))

    print(f"Current {symbol} testnet price: {decimal_to_str(current_price)}")
    print(f"Grid lower price: {decimal_to_str(lower_price)}")
    print(f"Grid upper price: {decimal_to_str(upper_price)}")

    service = GridStrategyService()

    grid = {
        "symbol": symbol,
        "lower_price": decimal_to_str(lower_price),
        "upper_price": decimal_to_str(upper_price),
        "grids": 6,
        "quantity_per_order": "0.001",
        "mode": "NEUTRAL",
        "time_in_force": "GTC",
    }

    summary = service.place_grid(grid)

    print("\nGrid strategy completed")
    print(f"Strategy ID: {summary.strategy_id}")
    print(f"Symbol: {summary.symbol}")
    print(f"Current Price: {summary.current_price}")
    print(f"Lower Price: {summary.lower_price}")
    print(f"Upper Price: {summary.upper_price}")
    print(f"Orders Placed: {summary.orders_placed}")

    print("\nGrid orders:")
    for order in summary.order_summaries:
        print(
            f"- Order ID: {order.order_id}, "
            f"Side/Type: {order.raw_response.get('side')} {order.order_type}, "
            f"Price: {order.price}, "
            f"Status: {order.status}"
        )


if __name__ == "__main__":
    main()