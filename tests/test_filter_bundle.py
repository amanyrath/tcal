import pytest

from touchstonecal.filter_bundle import (
    decode_filter_bundle,
    encode_filter_bundle,
    parse_calendar_feed_options,
)
from touchstonecal.filters import EventFilters


def test_filter_bundle_roundtrip():
    token = encode_filter_bundle(
        gyms=("pacific-pipe", "ironworks"),
        types=("intro to climbing class", "power vinyasa"),
        no_gym_prefix=True,
    )
    filters, no_gym_prefix = decode_filter_bundle(token)
    assert filters == EventFilters(
        gyms=("pacific-pipe", "ironworks"),
        types=("intro to climbing class", "power vinyasa"),
        exact_type_match=True,
    )
    assert no_gym_prefix is True


def test_parse_calendar_feed_options_prefers_f_bundle():
    token = encode_filter_bundle(
        gyms=("pacific-pipe",),
        types=("vinyasa",),
        no_gym_prefix=True,
    )
    filters, no_gym_prefix = parse_calendar_feed_options(f"f={token}")
    assert filters.gyms == ("pacific-pipe",)
    assert filters.types == ("vinyasa",)
    assert filters.exact_type_match is True
    assert no_gym_prefix is True


def test_parse_calendar_feed_options_falls_back_to_plain_query():
    filters, no_gym_prefix = parse_calendar_feed_options(
        "gym=ironworks&type=intro&no_gym_prefix=1"
    )
    assert filters.gyms == ("ironworks",)
    assert filters.types == ("intro",)
    assert no_gym_prefix is True


def test_decode_filter_bundle_rejects_invalid_token():
    with pytest.raises(ValueError):
        decode_filter_bundle("not-a-valid-token")
