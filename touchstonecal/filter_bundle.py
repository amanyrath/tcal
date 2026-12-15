"""Compact, URL-safe encoding for calendar feed filters."""

from __future__ import annotations

import base64
import binascii
import json
import zlib

from .filters import EventFilters, parse_event_filters

_MAX_BUNDLE_BYTES = 16_384


def encode_filter_bundle(
    *,
    gyms: tuple[str, ...] = (),
    types: tuple[str, ...] = (),
    hidden_groups: tuple[str, ...] = (),
    off_groups: tuple[str, ...] = (),
    no_gym_prefix: bool = False,
) -> str:
    payload: dict[str, object] = {}
    if gyms:
        payload["g"] = list(gyms)
    if types:
        payload["t"] = list(types)
    if hidden_groups:
        payload["h"] = list(hidden_groups)
    if off_groups:
        payload["o"] = list(off_groups)
    if no_gym_prefix:
        payload["p"] = 1

    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    if len(raw) > _MAX_BUNDLE_BYTES:
        raise ValueError("Filter bundle payload is too large")

    compressed = zlib.compress(raw, level=9)
    return base64.urlsafe_b64encode(compressed).decode("ascii").rstrip("=")


def decode_filter_bundle(token: str) -> tuple[EventFilters, bool]:
    if not token or len(token) > _MAX_BUNDLE_BYTES * 2:
        raise ValueError("Invalid filter bundle token")

    padded = token + "=" * (-len(token) % 4)
    try:
        compressed = base64.urlsafe_b64decode(padded.encode("ascii"))
        raw = zlib.decompress(compressed)
    except (binascii.Error, ValueError, zlib.error) as exc:
        raise ValueError("Invalid filter bundle token") from exc

    if len(raw) > _MAX_BUNDLE_BYTES:
        raise ValueError("Filter bundle payload is too large")

    try:
        payload = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ValueError("Invalid filter bundle payload") from exc

    if not isinstance(payload, dict):
        raise ValueError("Invalid filter bundle payload")

    gyms_raw = payload.get("g", [])
    types_raw = payload.get("t", [])
    hidden_raw = payload.get("h", [])
    off_raw = payload.get("o", [])
    if (
        not isinstance(gyms_raw, list)
        or not isinstance(types_raw, list)
        or not isinstance(hidden_raw, list)
        or not isinstance(off_raw, list)
    ):
        raise ValueError("Invalid filter bundle payload")

    gyms = tuple(str(gym).lower() for gym in gyms_raw if str(gym).strip())
    types = tuple(str(value).lower() for value in types_raw if str(value).strip())
    hidden_groups = tuple(str(group) for group in hidden_raw if str(group).strip())
    off_groups = tuple(str(group) for group in off_raw if str(group).strip())
    excluded_groups = hidden_groups + off_groups
    no_gym_prefix = payload.get("p") == 1
    return (
        EventFilters(
            gyms=gyms,
            types=types,
            excluded_groups=excluded_groups,
            exact_type_match=bool(types),
        ),
        no_gym_prefix,
    )


def parse_calendar_feed_options(query: str) -> tuple[EventFilters, bool]:
    """Parse gym/type query params or a compact ``f`` bundle token."""
    from urllib.parse import parse_qs

    params = parse_qs(query.lstrip("?"))
    bundle = params.get("f", [None])[0]
    if bundle:
        return decode_filter_bundle(bundle)

    filters = parse_event_filters(query)
    no_gym_prefix = params.get("no_gym_prefix", ["0"])[0] == "1"
    return filters, no_gym_prefix
