from typing import Any

import typer
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.json import JSON

from bot.client import BinanceFuturesClient
from bot.exceptions import BinanceAPIError, ConfigError, NetworkError, OrderPlacementError, ValidationError
from bot.logging_config import setup_logging
from bot.orders import OrderService
from bot.strategies import GridStrategyService, SyntheticOCOService, TWAPStrategyService


app = typer.Typer(
    help="Professional Binance Futures Testnet trading bot CLI.",
    no_args_is_help=True,
)

console = Console()


# ---------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------


def print_success(message: str) -> None:
    console.print(Panel(message, title="Success", border_style="green"))


def print_error(message: str) -> None:
    console.print(Panel(message, title="Error", border_style="red"))


def print_info(message: str) -> None:
    console.print(Panel(message, title="Info", border_style="cyan"))


def handle_cli_error(exc: Exception) -> None:
    if isinstance(exc, ValidationError):
        print_error(f"Validation failed:\n{exc}")
        raise typer.Exit(code=1)

    if isinstance(exc, ConfigError):
        print_error(f"Configuration error:\n{exc}")
        raise typer.Exit(code=1)

    if isinstance(exc, OrderPlacementError):
        print_error(f"Order placement failed:\n{exc}")
        raise typer.Exit(code=1)

    if isinstance(exc, BinanceAPIError):
        print_error(f"Binance API error:\n{exc}")
        raise typer.Exit(code=1)

    if isinstance(exc, NetworkError):
        print_error(f"Network error:\n{exc}")
        raise typer.Exit(code=1)

    print_error(f"Unexpected error:\n{exc}")
    raise typer.Exit(code=1)


def print_raw_response(raw_response: dict[str, Any]) -> None:
    console.print("\n[bold]Raw Response[/bold]")
    console.print(JSON.from_data(raw_response))


def print_order_summary(summary: Any, show_raw: bool = False) -> None:
    table = Table(title="Order Response", show_lines=True)

    table.add_column("Field", style="bold cyan")
    table.add_column("Value", style="white")

    rows = [
        ("Order ID", summary.order_id),
        ("Algo ID", summary.algo_id),
        ("Client Order ID", summary.client_order_id),
        ("Client Algo ID", summary.client_algo_id),
        ("Symbol", summary.symbol),
        ("Status", summary.status),
        ("Order Type", summary.order_type),
        ("Executed Qty", summary.executed_qty),
        ("Avg Price", summary.avg_price),
        ("Price", summary.price),
        ("Trigger Price", summary.trigger_price),
    ]

    for key, value in rows:
        if value is not None:
            table.add_row(key, str(value))

    console.print(table)

    if show_raw:
        print_raw_response(summary.raw_response)


def print_strategy_orders(title: str, order_summaries: list[Any], show_raw: bool = False) -> None:
    table = Table(title=title, show_lines=True)

    table.add_column("Order ID", style="cyan")
    table.add_column("Algo ID", style="cyan")
    table.add_column("Side", style="bold")
    table.add_column("Type", style="bold")
    table.add_column("Price")
    table.add_column("Trigger")
    table.add_column("Status", style="green")

    for order in order_summaries:
        side = order.raw_response.get("side", "-")

        table.add_row(
            str(order.order_id or "-"),
            str(order.algo_id or "-"),
            str(side),
            str(order.order_type or "-"),
            str(order.price or "-"),
            str(order.trigger_price or "-"),
            str(order.status or "-"),
        )

    console.print(table)

    if show_raw:
        for order in order_summaries:
            print_raw_response(order.raw_response)


# ---------------------------------------------------------------------
# Health / account commands
# ---------------------------------------------------------------------


@app.command()
def ping() -> None:
    """
    Test Binance Futures Testnet connectivity.
    """
    setup_logging()

    try:
        with BinanceFuturesClient() as client:
            client.ping()
            server_time = client.get_server_time()

        print_success(f"Connected to Binance Futures Testnet.\nServer time: {server_time}")

    except Exception as exc:
        handle_cli_error(exc)


@app.command()
def balance(
    show_raw: bool = typer.Option(False, "--raw", help="Show full raw Binance response."),
) -> None:
    """
    Show Futures testnet account balance.
    """
    setup_logging()

    try:
        with BinanceFuturesClient() as client:
            response = client.get_account_balance()

        table = Table(title="Futures Testnet Balance", show_lines=True)
        table.add_column("Asset", style="bold cyan")
        table.add_column("Balance")
        table.add_column("Available")
        table.add_column("Cross Wallet")

        for item in response:
            asset = item.get("asset", "-")
            balance_value = item.get("balance", "-")
            available = item.get("availableBalance", "-")
            cross_wallet = item.get("crossWalletBalance", "-")

            if asset == "USDT" or balance_value not in {"0", "0.00000000", "0.0"}:
                table.add_row(asset, balance_value, available, cross_wallet)

        console.print(table)

        if show_raw:
            console.print(JSON.from_data(response))

    except Exception as exc:
        handle_cli_error(exc)


# ---------------------------------------------------------------------
# Basic order commands
# ---------------------------------------------------------------------


@app.command()
def market(
    symbol: str = typer.Option(..., "--symbol", "-s", help="Symbol, e.g. BTCUSDT."),
    side: str = typer.Option(..., "--side", help="BUY or SELL."),
    quantity: str = typer.Option(..., "--quantity", "-q", help="Order quantity."),
    reduce_only: bool = typer.Option(False, "--reduce-only", help="Place as reduce-only order."),
    client_order_id: str | None = typer.Option(None, "--client-order-id", help="Optional client order ID."),
    show_raw: bool = typer.Option(False, "--raw", help="Show full raw Binance response."),
) -> None:
    """
    Place a MARKET order.
    """
    setup_logging()

    try:
        service = OrderService()

        summary = service.place_order(
            {
                "symbol": symbol,
                "side": side,
                "type": "MARKET",
                "quantity": quantity,
                "reduce_only": reduce_only,
                "client_order_id": client_order_id,
            }
        )

        print_success("Market order submitted.")
        print_order_summary(summary, show_raw=show_raw)

    except Exception as exc:
        handle_cli_error(exc)


@app.command()
def limit(
    symbol: str = typer.Option(..., "--symbol", "-s", help="Symbol, e.g. BTCUSDT."),
    side: str = typer.Option(..., "--side", help="BUY or SELL."),
    quantity: str = typer.Option(..., "--quantity", "-q", help="Order quantity."),
    price: str = typer.Option(..., "--price", "-p", help="Limit price."),
    time_in_force: str = typer.Option("GTC", "--time-in-force", help="GTC, IOC, or FOK."),
    reduce_only: bool = typer.Option(False, "--reduce-only", help="Place as reduce-only order."),
    client_order_id: str | None = typer.Option(None, "--client-order-id", help="Optional client order ID."),
    show_raw: bool = typer.Option(False, "--raw", help="Show full raw Binance response."),
) -> None:
    """
    Place a LIMIT order.
    """
    setup_logging()

    try:
        service = OrderService()

        summary = service.place_order(
            {
                "symbol": symbol,
                "side": side,
                "type": "LIMIT",
                "quantity": quantity,
                "price": price,
                "time_in_force": time_in_force,
                "reduce_only": reduce_only,
                "client_order_id": client_order_id,
            }
        )

        print_success("Limit order submitted.")
        print_order_summary(summary, show_raw=show_raw)

    except Exception as exc:
        handle_cli_error(exc)


@app.command("stop-limit")
def stop_limit(
    symbol: str = typer.Option(..., "--symbol", "-s", help="Symbol, e.g. BTCUSDT."),
    side: str = typer.Option(..., "--side", help="BUY or SELL."),
    quantity: str = typer.Option(..., "--quantity", "-q", help="Order quantity."),
    stop_price: str = typer.Option(..., "--stop-price", help="Trigger price."),
    price: str = typer.Option(..., "--price", "-p", help="Limit price after trigger."),
    time_in_force: str = typer.Option("GTC", "--time-in-force", help="GTC, IOC, or FOK."),
    working_type: str = typer.Option("CONTRACT_PRICE", "--working-type", help="CONTRACT_PRICE or MARK_PRICE."),
    reduce_only: bool = typer.Option(False, "--reduce-only", help="Place as reduce-only order."),
    client_order_id: str | None = typer.Option(None, "--client-order-id", help="Optional client algo ID."),
    show_raw: bool = typer.Option(False, "--raw", help="Show full raw Binance response."),
) -> None:
    """
    Place a STOP-LIMIT conditional algo order.
    """
    setup_logging()

    try:
        service = OrderService()

        summary = service.place_order(
            {
                "symbol": symbol,
                "side": side,
                "type": "STOP_LIMIT",
                "quantity": quantity,
                "stop_price": stop_price,
                "price": price,
                "time_in_force": time_in_force,
                "working_type": working_type,
                "reduce_only": reduce_only,
                "client_order_id": client_order_id,
            }
        )

        print_success("Stop-limit order submitted.")
        print_order_summary(summary, show_raw=show_raw)

    except Exception as exc:
        handle_cli_error(exc)


# ---------------------------------------------------------------------
# Synthetic OCO commands
# ---------------------------------------------------------------------


@app.command()
def oco(
    symbol: str = typer.Option(..., "--symbol", "-s", help="Symbol, e.g. BTCUSDT."),
    side: str = typer.Option(..., "--side", help="BUY or SELL."),
    quantity: str = typer.Option(..., "--quantity", "-q", help="Quantity for each OCO leg."),
    stop_price: str = typer.Option(..., "--stop-price", help="Stop-loss trigger price."),
    stop_limit_price: str = typer.Option(..., "--stop-limit-price", help="Stop-loss limit price."),
    take_profit_price: str = typer.Option(..., "--take-profit-price", help="Take-profit trigger price."),
    take_profit_limit_price: str = typer.Option(..., "--take-profit-limit-price", help="Take-profit limit price."),
    time_in_force: str = typer.Option("GTC", "--time-in-force", help="GTC, IOC, or FOK."),
    working_type: str = typer.Option("CONTRACT_PRICE", "--working-type", help="CONTRACT_PRICE or MARK_PRICE."),
    reduce_only: bool = typer.Option(False, "--reduce-only", help="Place both legs as reduce-only."),
    group_id: str | None = typer.Option(None, "--group-id", help="Optional OCO group ID."),
    show_raw: bool = typer.Option(False, "--raw", help="Show full raw Binance response."),
) -> None:
    """
    Place a synthetic Futures OCO pair.

    This places two linked conditional algo orders:
    STOP and TAKE_PROFIT.
    """
    setup_logging()

    try:
        service = SyntheticOCOService()

        summary = service.place_oco(
            {
                "symbol": symbol,
                "side": side,
                "quantity": quantity,
                "stop_price": stop_price,
                "stop_limit_price": stop_limit_price,
                "take_profit_price": take_profit_price,
                "take_profit_limit_price": take_profit_limit_price,
                "time_in_force": time_in_force,
                "working_type": working_type,
                "reduce_only": reduce_only,
                "group_id": group_id,
            }
        )

        print_success(
            "Synthetic OCO submitted.\n"
            "Reminder: this is app-level OCO. If one leg triggers, cancel the other leg from the app."
        )

        strategy_table = Table(title="Synthetic OCO Summary", show_lines=True)
        strategy_table.add_column("Field", style="bold cyan")
        strategy_table.add_column("Value")

        strategy_table.add_row("Group ID", summary.group_id)
        strategy_table.add_row("Symbol", summary.symbol)
        strategy_table.add_row("Side", summary.side)
        strategy_table.add_row("Quantity", summary.quantity)

        console.print(strategy_table)

        print_strategy_orders(
            "OCO Legs",
            [summary.stop_loss_leg, summary.take_profit_leg],
            show_raw=show_raw,
        )

    except Exception as exc:
        handle_cli_error(exc)


@app.command("cancel-algo")
def cancel_algo(
    algo_id: int | None = typer.Option(None, "--algo-id", help="Binance algo ID."),
    client_algo_id: str | None = typer.Option(None, "--client-algo-id", help="Client algo ID."),
    show_raw: bool = typer.Option(False, "--raw", help="Show full raw Binance response."),
) -> None:
    """
    Cancel a Binance algo order by algo ID or client algo ID.
    """
    setup_logging()

    try:
        service = OrderService()

        response = service.cancel_algo_order(
            algo_id=algo_id,
            client_algo_id=client_algo_id,
        )

        print_success("Algo order cancelled.")

        if show_raw:
            console.print(JSON.from_data(response))
        else:
            table = Table(title="Cancel Algo Response", show_lines=True)
            table.add_column("Field", style="bold cyan")
            table.add_column("Value")

            for key, value in response.items():
                table.add_row(str(key), str(value))

            console.print(table)

    except Exception as exc:
        handle_cli_error(exc)


@app.command("query-algo")
def query_algo(
    algo_id: int | None = typer.Option(None, "--algo-id", help="Binance algo ID."),
    client_algo_id: str | None = typer.Option(None, "--client-algo-id", help="Client algo ID."),
) -> None:
    """
    Query a Binance algo order by algo ID or client algo ID.
    """
    setup_logging()

    try:
        service = OrderService()

        response = service.query_algo_order(
            algo_id=algo_id,
            client_algo_id=client_algo_id,
        )

        console.print(JSON.from_data(response))

    except Exception as exc:
        handle_cli_error(exc)


# ---------------------------------------------------------------------
# Strategy commands
# ---------------------------------------------------------------------


@app.command()
def twap(
    symbol: str = typer.Option(..., "--symbol", "-s", help="Symbol, e.g. BTCUSDT."),
    side: str = typer.Option(..., "--side", help="BUY or SELL."),
    total_quantity: str = typer.Option(..., "--total-quantity", help="Total quantity to split."),
    slices: int = typer.Option(..., "--slices", help="Number of child orders."),
    interval_seconds: float = typer.Option(1.0, "--interval-seconds", help="Delay between child orders."),
    order_type: str = typer.Option("MARKET", "--order-type", help="MARKET or LIMIT."),
    limit_price: str | None = typer.Option(None, "--limit-price", help="Required for LIMIT TWAP."),
    time_in_force: str = typer.Option("GTC", "--time-in-force", help="Used for LIMIT TWAP."),
    show_raw: bool = typer.Option(False, "--raw", help="Show full raw Binance responses."),
) -> None:
    """
    Run a local TWAP strategy.
    """
    setup_logging()

    try:
        service = TWAPStrategyService()

        summary = service.place_twap(
            {
                "symbol": symbol,
                "side": side,
                "total_quantity": total_quantity,
                "slices": slices,
                "interval_seconds": interval_seconds,
                "order_type": order_type,
                "limit_price": limit_price,
                "time_in_force": time_in_force,
            }
        )

        print_success("TWAP strategy completed.")

        strategy_table = Table(title="TWAP Summary", show_lines=True)
        strategy_table.add_column("Field", style="bold cyan")
        strategy_table.add_column("Value")

        strategy_table.add_row("Strategy ID", summary.strategy_id)
        strategy_table.add_row("Symbol", summary.symbol)
        strategy_table.add_row("Side", summary.side)
        strategy_table.add_row("Total Quantity", summary.total_quantity)
        strategy_table.add_row("Slices Requested", str(summary.slices_requested))
        strategy_table.add_row("Slices Placed", str(summary.slices_placed))
        strategy_table.add_row("Interval Seconds", str(summary.interval_seconds))

        console.print(strategy_table)

        print_strategy_orders("TWAP Child Orders", summary.order_summaries, show_raw=show_raw)

    except Exception as exc:
        handle_cli_error(exc)


@app.command()
def grid(
    symbol: str = typer.Option(..., "--symbol", "-s", help="Symbol, e.g. BTCUSDT."),
    lower_price: str = typer.Option(..., "--lower-price", help="Grid lower price."),
    upper_price: str = typer.Option(..., "--upper-price", help="Grid upper price."),
    grids: int = typer.Option(..., "--grids", help="Number of grid levels."),
    quantity_per_order: str = typer.Option(..., "--quantity-per-order", help="Quantity per grid order."),
    mode: str = typer.Option("NEUTRAL", "--mode", help="NEUTRAL, BUY_ONLY, or SELL_ONLY."),
    time_in_force: str = typer.Option("GTC", "--time-in-force", help="GTC, IOC, or FOK."),
    show_raw: bool = typer.Option(False, "--raw", help="Show full raw Binance responses."),
) -> None:
    """
    Run a local Grid strategy.
    """
    setup_logging()

    try:
        service = GridStrategyService()

        summary = service.place_grid(
            {
                "symbol": symbol,
                "lower_price": lower_price,
                "upper_price": upper_price,
                "grids": grids,
                "quantity_per_order": quantity_per_order,
                "mode": mode,
                "time_in_force": time_in_force,
            }
        )

        print_success("Grid strategy completed.")

        strategy_table = Table(title="Grid Summary", show_lines=True)
        strategy_table.add_column("Field", style="bold cyan")
        strategy_table.add_column("Value")

        strategy_table.add_row("Strategy ID", summary.strategy_id)
        strategy_table.add_row("Symbol", summary.symbol)
        strategy_table.add_row("Current Price", summary.current_price)
        strategy_table.add_row("Lower Price", summary.lower_price)
        strategy_table.add_row("Upper Price", summary.upper_price)
        strategy_table.add_row("Grids Requested", str(summary.grids_requested))
        strategy_table.add_row("Orders Placed", str(summary.orders_placed))

        console.print(strategy_table)

        print_strategy_orders("Grid Orders", summary.order_summaries, show_raw=show_raw)

    except Exception as exc:
        handle_cli_error(exc)


if __name__ == "__main__":
    app()