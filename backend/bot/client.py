import time
from typing import Any, Literal

import httpx

from bot.config import Settings, get_settings
from bot.exceptions import BinanceAPIError, ConfigError, NetworkError
from bot.logging_config import get_logger
from bot.signing import build_signed_query_string, sign_params


HttpMethod = Literal["GET", "POST", "DELETE", "PUT"]


class BinanceFuturesClient:
    """
    Minimal Binance USD-M Futures REST client.

    This class handles:
    - base URL configuration
    - API key headers
    - signed request generation
    - network error handling
    - Binance API error handling
    - request/response logging
    """

    def __init__(self, settings: Settings | None = None):
        self.settings = settings or get_settings()

        if not self.settings.testnet_mode:
            raise ConfigError(
                "TESTNET_MODE must be true for this application task. "
                "This bot is designed for Binance Futures Testnet only."
            )

        self.settings.validate_credentials()

        self.base_url = self.settings.binance_futures_base_url
        self.api_key = self.settings.binance_api_key
        self.api_secret = self.settings.binance_api_secret.get_secret_value()
        self.recv_window = self.settings.binance_recv_window

        self.logger = get_logger("trading_bot.client")

        self._client = httpx.Client(
            base_url=self.base_url,
            timeout=self.settings.request_timeout_seconds,
            headers={
                "X-MBX-APIKEY": self.api_key,
                "User-Agent": "primetrade-python-trading-bot/0.1.0",
            },
        )

    @staticmethod
    def _timestamp_ms() -> int:
        return int(time.time() * 1000)

    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> "BinanceFuturesClient":
        return self

    def __exit__(self, exc_type, exc_value, traceback) -> None:
        self.close()

    def _request(
        self,
        method: HttpMethod,
        endpoint: str,
        params: dict[str, Any] | None = None,
        signed: bool = False,
    ) -> Any:
        """
        Send request to Binance Futures API.
        """
        request_params = dict(params or {})

        if signed:
            request_params["timestamp"] = self._timestamp_ms()
            request_params["recvWindow"] = self.recv_window
            request_params = sign_params(
                params=request_params,
                api_secret=self.api_secret,
            )

        self.logger.info(
            "Sending Binance API request",
            extra={
                "extra_data": {
                    "method": method,
                    "endpoint": endpoint,
                    "signed": signed,
                    "params": request_params,
                }
            },
        )

        try:
            response = self._client.request(
                method=method,
                url=endpoint,
                params=request_params,
            )

        except httpx.TimeoutException as exc:
            self.logger.error(
                "Binance API request timed out",
                extra={
                    "extra_data": {
                        "method": method,
                        "endpoint": endpoint,
                        "params": request_params,
                    }
                },
                exc_info=True,
            )
            raise NetworkError("Binance API request timed out.") from exc

        except httpx.NetworkError as exc:
            self.logger.error(
                "Binance API network error",
                extra={
                    "extra_data": {
                        "method": method,
                        "endpoint": endpoint,
                        "params": request_params,
                    }
                },
                exc_info=True,
            )
            raise NetworkError("Network error while calling Binance API.") from exc

        except httpx.HTTPError as exc:
            self.logger.error(
                "Unexpected HTTP error while calling Binance API",
                extra={
                    "extra_data": {
                        "method": method,
                        "endpoint": endpoint,
                        "params": request_params,
                    }
                },
                exc_info=True,
            )
            raise NetworkError("Unexpected HTTP error while calling Binance API.") from exc

        return self._handle_response(
            response=response,
            method=method,
            endpoint=endpoint,
        )

    def signed_form_post(
        self,
        endpoint: str,
        params: dict[str, Any] | None = None,
    ) -> Any:
        """
        Send a signed POST request as application/x-www-form-urlencoded body.

        This sends the exact same payload string that was used to generate
        the HMAC signature. Useful for endpoints that are stricter with
        signed POST handling, such as algo order endpoints.
        """
        request_params = dict(params or {})
        request_params["timestamp"] = self._timestamp_ms()
        request_params["recvWindow"] = self.recv_window

        signed_body = build_signed_query_string(
            params=request_params,
            api_secret=self.api_secret,
        )

        self.logger.info(
            "Sending Binance signed form POST request",
            extra={
                "extra_data": {
                    "method": "POST",
                    "endpoint": endpoint,
                    "signed": True,
                    "params": request_params,
                }
            },
        )

        try:
            response = self._client.post(
                url=endpoint,
                content=signed_body,
                headers={
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            )

        except httpx.TimeoutException as exc:
            self.logger.error(
                "Binance signed form POST request timed out",
                extra={
                    "extra_data": {
                        "method": "POST",
                        "endpoint": endpoint,
                        "params": request_params,
                    }
                },
                exc_info=True,
            )
            raise NetworkError("Binance API request timed out.") from exc

        except httpx.NetworkError as exc:
            self.logger.error(
                "Binance signed form POST network error",
                extra={
                    "extra_data": {
                        "method": "POST",
                        "endpoint": endpoint,
                        "params": request_params,
                    }
                },
                exc_info=True,
            )
            raise NetworkError("Network error while calling Binance API.") from exc

        except httpx.HTTPError as exc:
            self.logger.error(
                "Unexpected HTTP error during signed form POST",
                extra={
                    "extra_data": {
                        "method": "POST",
                        "endpoint": endpoint,
                        "params": request_params,
                    }
                },
                exc_info=True,
            )
            raise NetworkError("Unexpected HTTP error while calling Binance API.") from exc

        return self._handle_response(
            response=response,
            method="POST",
            endpoint=endpoint,
        )

    def _handle_response(
        self,
        response: httpx.Response,
        method: str,
        endpoint: str,
    ) -> Any:
        """
        Parse, log, and validate Binance API response.
        """
        response_data = self._parse_response(response)

        self.logger.info(
            "Received Binance API response",
            extra={
                "extra_data": {
                    "method": method,
                    "endpoint": endpoint,
                    "status_code": response.status_code,
                    "response": response_data,
                }
            },
        )

        if response.status_code >= 400:
            message = self._extract_error_message(response_data)

            self.logger.error(
                "Binance API returned an error",
                extra={
                    "extra_data": {
                        "method": method,
                        "endpoint": endpoint,
                        "status_code": response.status_code,
                        "response": response_data,
                    }
                },
            )

            raise BinanceAPIError(
                message=message,
                status_code=response.status_code,
                response=response_data if isinstance(response_data, dict) else {},
            )

        return response_data

    @staticmethod
    def _parse_response(response: httpx.Response) -> Any:
        """
        Parse Binance response safely.
        """
        if not response.text:
            return {}

        try:
            return response.json()
        except ValueError:
            return {
                "raw_response": response.text,
            }

    @staticmethod
    def _extract_error_message(response_data: Any) -> str:
        """
        Extract useful Binance error message.
        """
        if isinstance(response_data, dict):
            code = response_data.get("code")
            msg = response_data.get("msg")

            if code is not None and msg:
                return f"Binance API error {code}: {msg}"

            if msg:
                return str(msg)

        return "Binance API returned an error."

    def public_request(
        self,
        method: HttpMethod,
        endpoint: str,
        params: dict[str, Any] | None = None,
    ) -> Any:
        return self._request(
            method=method,
            endpoint=endpoint,
            params=params,
            signed=False,
        )

    def signed_request(
        self,
        method: HttpMethod,
        endpoint: str,
        params: dict[str, Any] | None = None,
    ) -> Any:
        return self._request(
            method=method,
            endpoint=endpoint,
            params=params,
            signed=True,
        )

    def ping(self) -> Any:
        """
        Test Binance Futures API connectivity.
        """
        return self.public_request("GET", "/fapi/v1/ping")

    def get_server_time(self) -> Any:
        """
        Get Binance server time.
        """
        return self.public_request("GET", "/fapi/v1/time")

    def get_exchange_info(self) -> Any:
        """
        Get exchange trading rules and symbol metadata.
        """
        return self.public_request("GET", "/fapi/v1/exchangeInfo")

    def get_account_balance(self) -> Any:
        """
        Get Futures account balance.
        """
        return self.signed_request("GET", "/fapi/v2/balance")