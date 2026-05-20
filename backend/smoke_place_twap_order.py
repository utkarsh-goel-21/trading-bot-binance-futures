from bot.logging_config import setup_logging
from bot.strategies import TWAPStrategyService


def main() -> None:
    setup_logging()

    service = TWAPStrategyService()

    twap = {
        "symbol": "BTCUSDT",
        "side": "BUY",
        "total_quantity": "0.003",
        "slices": 3,
        "interval_seconds": 1,
        "order_type": "MARKET",
    }

    summary = service.place_twap(twap)

    print("\nTWAP strategy completed")
    print(f"Strategy ID: {summary.strategy_id}")
    print(f"Symbol: {summary.symbol}")
    print(f"Side: {summary.side}")
    print(f"Total Quantity: {summary.total_quantity}")
    print(f"Slices Requested: {summary.slices_requested}")
    print(f"Slices Placed: {summary.slices_placed}")

    print("\nChild orders:")
    for order in summary.order_summaries:
        print(
            f"- Order ID: {order.order_id}, "
            f"Status: {order.status}, "
            f"Qty: {order.executed_qty}, "
            f"Avg Price: {order.avg_price}"
        )


if __name__ == "__main__":
    main()