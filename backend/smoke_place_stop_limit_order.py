from bot.logging_config import setup_logging
from bot.orders import OrderService


def main() -> None:
    setup_logging()

    service = OrderService()

    order = {
        "symbol": "BTCUSDT",
        "side": "BUY",
        "type": "STOP_LIMIT",
        "quantity": "0.006",
        "stop_price": "120000",
        "price": "120100",
        "time_in_force": "GTC",
        "working_type": "CONTRACT_PRICE",
        "client_order_id": "demo-stop-limit-001",
    }

    summary = service.place_order(order)

    print("\nStop-limit order placed successfully")
    print(f"Algo ID: {summary.algo_id}")
    print(f"Client Algo ID: {summary.client_algo_id}")
    print(f"Symbol: {summary.symbol}")
    print(f"Status: {summary.status}")
    print(f"Order Type: {summary.order_type}")
    print(f"Price: {summary.price}")
    print(f"Trigger Price: {summary.trigger_price}")
    print("\nRaw Response:")
    print(summary.raw_response)


if __name__ == "__main__":
    main()