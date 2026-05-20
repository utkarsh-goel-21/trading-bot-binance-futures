# PrimeTrade Binance Futures Testnet Trading Bot

A professional Python-based trading bot for **Binance USD-M Futures Testnet** with a clean backend architecture, CLI controls, FastAPI API layer, structured logging, and a responsive React dashboard for non-coder users.

This project was built for the **Python Developer Application Task** and extends the required scope with advanced order types, strategy workflows, leverage and margin controls, API endpoints, and a lightweight production-style UI.

---

## Overview

PrimeTrade is a simplified but professionally structured trading bot that can place and manage testnet trades on Binance Futures.

The project supports:

- Market orders
- Limit orders
- Stop-Limit conditional orders
- Synthetic OCO strategy
- TWAP strategy
- Grid strategy
- Margin mode configuration
- Leverage configuration
- CLI usage
- FastAPI backend
- React dashboard
- Structured logging
- Safe error handling

The application is designed to be easy to run, easy to review, and easy to extend.

---

## Important Notice

This project is configured for **Binance Futures Testnet only**.

It does not use real funds.

```text
Base URL: https://testnet.binancefuture.com
```

The app intentionally does **not** auto-close open positions. If Binance blocks leverage or margin mode changes because a position is open, the app returns a clear warning instead of taking unsafe action.

---

## Features

### Core Task Requirements

- Python 3.x application
- Places orders on Binance Futures Testnet
- Supports both `BUY` and `SELL`
- Supports `MARKET` orders
- Supports `LIMIT` orders
- Accepts and validates user input through CLI
- Prints clean order summaries
- Logs API requests, responses, and errors
- Handles validation errors, Binance API errors, and network failures
- Uses a reusable structured codebase

### Bonus Features Implemented

- Stop-Limit conditional orders
- Synthetic OCO workflow
- TWAP strategy
- Grid strategy
- FastAPI backend
- React + Vite frontend dashboard
- Responsive non-coder UI
- Margin mode controls: `CROSSED` / `ISOLATED`
- Leverage controls: `1x` to `125x`
- Open order cleanup endpoint
- Log viewer endpoint and UI
- Professional README and log sample structure

---

## Tech Stack

### Backend

- Python 3.x
- FastAPI
- Typer
- Rich
- httpx
- Pydantic
- Binance USD-M Futures Testnet REST API

### Frontend

- React
- Vite
- TypeScript
- Tailwind CSS
- shadcn/ui
- lucide-react

---

## Project Structure

```text
trading-bot-binance-futures/
  backend/
    api/
      main.py
      routes/
        account.py
        health.py
        logs.py
        orders.py
        strategies.py

    bot/
      __init__.py
      client.py
      config.py
      exceptions.py
      logging_config.py
      orders.py
      schemas.py
      strategies.py
      trading_settings.py
      validators.py

    cli.py

  frontend/
    src/
      app/
      components/
        dashboard/
        layout/
        orders/
        strategies/
        ui/
      lib/
      pages/

  logs/
    app.log
    orders.log
    errors.log

  docs/
    log-samples/
    screenshots/

  .env.example
  .gitignore
  README.md
  requirements.txt
```

---

## Setup Instructions

### 1. Clone the repository

```bash
git clone <your-github-repo-url>
cd trading-bot-binance-futures
```

### 2. Create and activate virtual environment

```bash
python3 -m venv .venv
source .venv/bin/activate
```

For Windows:

```bash
.venv\Scripts\activate
```

### 3. Install backend dependencies

```bash
pip install -r requirements.txt
```

### 4. Create environment file

```bash
cp .env.example .env
```

Update `.env` with your Binance Futures Testnet API credentials:

```env
BINANCE_API_KEY=your_testnet_api_key_here
BINANCE_API_SECRET=your_testnet_api_secret_here
BINANCE_FUTURES_BASE_URL=https://testnet.binancefuture.com
TESTNET_MODE=true
LOG_DIR=logs
```

---

## Binance Futures Testnet Setup

1. Register or log in to Binance Futures Testnet.
2. Generate API credentials.
3. Add the API key and secret to `.env`.
4. Make sure the base URL is:

```text
https://testnet.binancefuture.com
```

---

## Running the CLI

All CLI commands should be run from the project root with:

```bash
PYTHONPATH=backend python backend/cli.py --help
```

### Test Binance connectivity

```bash
PYTHONPATH=backend python backend/cli.py ping
```

### Check account balance

```bash
PYTHONPATH=backend python backend/cli.py balance
```

---

## Order Examples Through CLI

### Place a MARKET order

```bash
PYTHONPATH=backend python backend/cli.py market \
  --symbol BTCUSDT \
  --side BUY \
  --quantity 0.001
```

### Place a LIMIT order

```bash
PYTHONPATH=backend python backend/cli.py limit \
  --symbol BTCUSDT \
  --side BUY \
  --quantity 0.006 \
  --price 10000
```

### Place a STOP-LIMIT order

```bash
PYTHONPATH=backend python backend/cli.py stop-limit \
  --symbol BTCUSDT \
  --side BUY \
  --quantity 0.006 \
  --stop-price 120000 \
  --price 120100
```

---

## Strategy Examples Through CLI

### Run TWAP strategy

```bash
PYTHONPATH=backend python backend/cli.py twap \
  --symbol BTCUSDT \
  --side BUY \
  --total-quantity 0.003 \
  --slices 3 \
  --interval-seconds 1 \
  --order-type MARKET
```

### Run Grid strategy

```bash
PYTHONPATH=backend python backend/cli.py grid \
  --symbol BTCUSDT \
  --lower-price 75100 \
  --upper-price 79800 \
  --grids 6 \
  --quantity-per-order 0.001 \
  --mode NEUTRAL
```

---

## Running the FastAPI Backend

Start the backend server:

```bash
PYTHONPATH=backend uvicorn api.main:app --reload
```

Open API docs:

```text
http://127.0.0.1:8000/docs
```

---

## Main API Endpoints

```text
GET  /health
GET  /health/binance

GET  /account/balance
POST /account/leverage
POST /account/margin-type
POST /account/trading-settings
POST /account/cleanup-symbol

POST /orders/market
POST /orders/limit
POST /orders/stop-limit

POST /strategies/oco
POST /strategies/twap
POST /strategies/grid

GET  /logs
GET  /logs/orders
GET  /logs/errors
```

---

## API Usage Examples

### Health check

```bash
curl http://127.0.0.1:8000/health
```

### Apply trading settings

```bash
curl -X POST http://127.0.0.1:8000/account/trading-settings \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTCUSDT",
    "margin_type": "CROSSED",
    "leverage": 5
  }'
```

If Binance blocks margin or leverage changes because an open position exists, the app returns a successful response with a clear warning.

Example:

```json
{
  "success": true,
  "message": "Trading settings applied.",
  "data": {
    "symbol": "BTCUSDT",
    "margin_type": "CROSSED",
    "leverage": 5,
    "margin_response": {
      "skipped": true,
      "reason": "open_position_exists"
    },
    "leverage_response": {
      "skipped": true,
      "reason": "isolated_open_position_blocks_leverage_reduction"
    }
  }
}
```

### Cleanup open orders for a symbol

```bash
curl -X POST http://127.0.0.1:8000/account/cleanup-symbol \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTCUSDT"
  }'
```

### Place MARKET order through API

```bash
curl -X POST http://127.0.0.1:8000/orders/market \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTCUSDT",
    "side": "BUY",
    "quantity": "0.001",
    "reduce_only": false
  }'
```

### Place LIMIT order through API

```bash
curl -X POST http://127.0.0.1:8000/orders/limit \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTCUSDT",
    "side": "BUY",
    "quantity": "0.006",
    "price": "10000",
    "time_in_force": "GTC",
    "reduce_only": false
  }'
```

### Place STOP-LIMIT order through API

```bash
curl -X POST http://127.0.0.1:8000/orders/stop-limit \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTCUSDT",
    "side": "BUY",
    "quantity": "0.006",
    "price": "120100",
    "stop_price": "120000",
    "time_in_force": "GTC",
    "working_type": "CONTRACT_PRICE",
    "reduce_only": false
  }'
```

---

## Frontend Dashboard

The project includes a responsive frontend dashboard for non-coder users.

The UI supports:

- Dashboard overview
- Account balance
- API status
- Binance testnet status
- Order ticket
- Margin mode and leverage controls
- Market / Limit / Stop-Limit order forms
- Strategy control page
- OCO / TWAP / Grid strategy forms
- Request preview
- Response preview
- Recent logs view

### Install frontend dependencies

```bash
cd frontend
npm install
```

### Run frontend

```bash
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

### Build frontend

```bash
npm run build
```

---

## Logging

The application writes logs to:

```text
logs/app.log
logs/orders.log
logs/errors.log
```

Log samples are included in:

```text
docs/log-samples/
```

The API also exposes log files through:

```text
GET /logs
GET /logs/orders
GET /logs/errors
```

---

## Log Sample Requirement

The task requires logs from at least:

- one MARKET order
- one LIMIT order

Suggested files:

```text
docs/log-samples/market_order.log
docs/log-samples/limit_order.log
```

To generate log samples:

```bash
grep "MARKET" logs/orders.log | tail -n 5 > docs/log-samples/market_order.log
grep "LIMIT" logs/orders.log | tail -n 5 > docs/log-samples/limit_order.log
```

If the above files are empty, use:

```bash
tail -n 30 logs/orders.log > docs/log-samples/recent_orders.log
```

---

## Error Handling

The project handles:

- Invalid CLI input
- Missing price for limit orders
- Missing trigger price for stop-limit orders
- Invalid leverage values
- Invalid margin mode values
- Binance API errors
- Network errors
- Open-order restrictions
- Open-position restrictions

The app returns clear error messages instead of crashing.

---

## Validation Rules

The app validates:

```text
symbol
side
order type
quantity
price
stop price
time in force
margin type
leverage
strategy parameters
```

Examples:

```text
side must be BUY or SELL
order type must be MARKET, LIMIT, or STOP_LIMIT
quantity must be positive
price is required for LIMIT orders
stop price is required for STOP-LIMIT orders
leverage must be between 1 and 125
margin type must be CROSSED or ISOLATED
```

---

## Strategy Notes

### Synthetic OCO

The OCO implementation places a stop-loss leg and a take-profit leg.

Important:

```text
This is a synthetic OCO implementation.
If one leg triggers, the other leg should be cancelled by the app/user.
```

### TWAP

TWAP splits a larger order into multiple smaller orders over time.

Example:

```text
Total quantity: 0.003
Slices: 3
Each child order: 0.001
```

### Grid

Grid places multiple limit orders across a price range.

Important:

```text
This is a simplified one-time grid placement system.
It is not a full auto-rebalancing grid engine.
```

---

## Safety Assumptions

- This project is for Binance Futures Testnet only.
- No real funds are used.
- The app does not auto-close positions.
- Margin and leverage changes may be skipped if Binance blocks them due to open positions.
- Cleanup endpoints cancel open orders, not open positions.
- API secrets must be stored only in `.env`.
- `.env` should never be committed.

---

## Final Verification Checklist

### Backend compile check

Run from the project root:

```bash
PYTHONPATH=backend python -m py_compile backend/bot/client.py
PYTHONPATH=backend python -m py_compile backend/bot/orders.py
PYTHONPATH=backend python -m py_compile backend/bot/strategies.py
PYTHONPATH=backend python -m py_compile backend/bot/trading_settings.py
PYTHONPATH=backend python -m py_compile backend/api/main.py
PYTHONPATH=backend python -m py_compile backend/cli.py
```

### Frontend build check

```bash
cd frontend
npm run build
cd ..
```

### Manual checks

- CLI ping works
- CLI balance works
- CLI market order works
- CLI limit order works
- API health works
- API market order works
- API limit order works
- API trading settings endpoint works
- Dashboard loads
- Orders UI works
- Strategies UI works
- Logs are generated

---

## Suggested Screenshots for Submission

Include screenshots of:

1. Dashboard overview
2. Orders page with request preview
3. Successful order response
4. Strategies page with successful Grid or TWAP response
5. FastAPI `/docs` page
6. Terminal output for successful MARKET and LIMIT orders

Save screenshots in:

```text
docs/screenshots/
```

---

## Deliverables

This repository includes:

```text
source code
README.md
requirements.txt
.env.example
log samples
CLI application
FastAPI backend
React frontend
```

---

## Submission

Submit the public GitHub repository link through the provided Google Form.

Do not submit API keys or `.env` file.

---

## Author Notes

This project was built with a focus on:

- clean code structure
- safe testnet execution
- reusable backend layers
- readable logging
- professional CLI output
- non-coder-friendly UI
- extensibility for future trading workflows