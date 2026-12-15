from __future__ import annotations

import hashlib
import json
import logging
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

from touchstonecal.cache import CACHE_TTL_SECONDS, get_cached_events, get_last_errors
from touchstonecal.http_util import BadRequest, parse_days
from touchstonecal.observability import init_observability
from touchstonecal.serialize import serialize_events_response

init_observability()
logger = logging.getLogger(__name__)


def _cache_control() -> str:
    # Browser: revalidate on every navigation (max-age=0, must-revalidate).
    # Edge: reuse origin response for CACHE_TTL_SECONDS so clients share one
    # warm snapshot without slamming origin on every open.
    return f"public, max-age=0, must-revalidate, s-maxage={CACHE_TTL_SECONDS}"


def _etag_for_body(body: bytes) -> str:
    digest = hashlib.sha256(body).hexdigest()
    return f'"{digest}"'


def _normalize_etag(value: str) -> str:
    value = value.strip()
    if value.startswith("W/"):
        value = value[2:].strip()
    if len(value) >= 2 and value[0] == value[-1] == '"':
        value = value[1:-1]
    return value


def _if_none_match_matches(header: str, etag: str) -> bool:
    header = header.strip()
    if header == "*":
        return True
    target = _normalize_etag(etag)
    return any(_normalize_etag(part) == target for part in header.split(",") if part.strip())


def _not_modified_since(header: str, updated: datetime) -> bool:
    try:
        since = parsedate_to_datetime(header)
    except (TypeError, ValueError, IndexError):
        return False
    if since.tzinfo is None:
        since = since.replace(tzinfo=timezone.utc)
    # HTTP dates have 1-second resolution; treat equal seconds as unmodified.
    return updated.replace(microsecond=0) <= since


class handler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        params = parse_qs(parsed.query)
        try:
            days_ahead = parse_days(params.get("days", [None])[0])
        except BadRequest as exc:
            self.send_error(400, explain=str(exc))
            return
        force = params.get("warm", ["0"])[0] == "1"

        try:
            events, updated_at = get_cached_events(days_ahead=days_ahead, force=force)
        except Exception as exc:  # noqa: BLE001
            logger.exception("Failed to build events response")
            self.send_error(502, explain=str(exc))
            return

        payload = serialize_events_response(events, updated_at, errors=get_last_errors())
        body = json.dumps(payload).encode("utf-8")
        updated = datetime.fromtimestamp(updated_at, tz=timezone.utc)
        etag = _etag_for_body(body)
        last_modified = updated.strftime("%a, %d %b %Y %H:%M:%S GMT")

        if_none_match = self.headers.get("If-None-Match")
        if_modified_since = self.headers.get("If-Modified-Since")
        # RFC 7232: If-None-Match takes precedence over If-Modified-Since.
        not_modified = False
        if if_none_match:
            not_modified = _if_none_match_matches(if_none_match, etag)
        elif if_modified_since:
            not_modified = _not_modified_since(if_modified_since, updated)

        if not_modified:
            self.send_response(304)
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", _cache_control())
            self.send_header("Last-Modified", last_modified)
            self.end_headers()
            return

        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("ETag", etag)
        self.send_header("Cache-Control", _cache_control())
        self.send_header("Last-Modified", last_modified)
        self.end_headers()
        self.wfile.write(body)
