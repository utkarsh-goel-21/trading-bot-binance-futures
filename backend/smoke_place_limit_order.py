from bot.logging_config import setup_logging
from bot.orders import OrderService


def main() -> None:
    setup_logging()

    service = OrderService()

    order = {
        "symbol": "BTCUSDT",
        "side": "BUY",
        "type": "LIMIT",
        "quantity": "0.006",
        "price": "10000",
        "time_in_force": "GTC",
    }

    summary = service.place_order(order)

    print("\nLimit order placed successfully")
    print(f"Order ID: {summary.order_id}")
    print(f"Client Order ID: {summary.client_order_id}")
    print(f"Symbol: {summary.symbol}")
    print(f"Status: {summary.status}")
    print(f"Executed Qty: {summary.executed_qty}")
    print(f"Avg Price: {summary.avg_price}")
    print("\nRaw Response:")
    print(summary.raw_response)


if __name__ == "__main__":
    main()