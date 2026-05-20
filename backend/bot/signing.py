import hmac
import hashlib
from typing import Any
from urllib.parse import urlencode


def build_query_string(params: dict[str, Any]) -> str:
    """
    Convert params into a deterministic Binance-compatible query string.

    None values are removed so optional empty fields do not get sent.
    """
    clean_params = {
        key: value
        for key, value in params.items()
        if value is not None
    }

    return urlencode(clean_params, doseq=True)


def create_signature(query_string: str, api_secret: str) -> str:
    """
    Create HMAC SHA256 signature for Binance signed endpoints.
    """
    return hmac.new(
        api_secret.encode("utf-8"),
        query_string.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def sign_params(params: dict[str, Any], api_secret: str) -> dict[str, Any]:
    """
    Add Binance signature to params dictionary.
    """
    query_string = build_query_string(params)
    signature = create_signature(query_string=query_string, api_secret=api_secret)

    signed_params = dict(params)
    signed_params["signature"] = signature

    return signed_params


def build_signed_query_string(params: dict[str, Any], api_secret: str) -> str:
    """
    Build the exact signed payload string.

    This is useful for POST form-body signed requests where we want to send
    exactly the same string that was used to generate the signature.
    """
    query_string = build_query_string(params)
    signature = create_signature(query_string=query_string, api_secret=api_secret)

    return f"{query_string}&signature={signature}"