from touchstonecal.api import CalendarEvent
from touchstonecal.filter_bundle import decode_filter_bundle, encode_filter_bundle
from touchstonecal.filters import EventFilters, filter_events


def _event(**overrides) -> CalendarEvent:
    defaults = {
        "uid": "touchstone-test@touchstonecal.local",
        "title": "Yoga for Climbers",
        "start_local": "2026-07-08 18:00:00",
        "end_local": "2026-07-08 19:00:00",
        "description": "",
        "capacity": None,
        "instructor": None,
        "session_sequence": 1,
        "session_count": 1,
        "plan_id": "",
        "plan_slug": None,
        "button_text": None,
        "summary": None,
        "source_url": "https://example.com",
        "gym_name": "Pacific Pipe",
        "gym_short_name": "Pacific Pipe",
        "gym_key": "pacific-pipe",
        "event_type": "Yoga for Climbers w/ Sam",
        "timezone": "America/Los_Angeles",
        "location": "Pacific Pipe",
        "background_color": "#96e700",
        "text_color": "#000000",
        "category_group": "yoga-classes",
    }
    defaults.update(overrides)
    return CalendarEvent(**defaults)


def test_filter_events_excludes_hidden_groups():
    events = [
        _event(),
        _event(
            uid="touchstone-wall@touchstonecal.local",
            title="Wall Closures",
            event_type="Wall Closures | See map for more information",
            category_group="gym-events",
            background_color="#4a197a",
            text_color="#ffffff",
        ),
    ]
    filters = EventFilters(
        gyms=("pacific-pipe",),
        types=("yoga for climbers",),
        excluded_groups=("gym-events",),
        exact_type_match=True,
    )
    filtered = filter_events(events, filters)
    assert [event.title for event in filtered] == ["Yoga for Climbers"]


def test_filter_events_uses_exact_type_match_for_bundle_exports():
    events = [
        _event(title="Vinyasa", event_type="Vinyasa w/ Sam"),
        _event(
            uid="touchstone-power@touchstonecal.local",
            title="Power Vinyasa",
            event_type="Power Vinyasa w/ Sam",
        ),
    ]
    exact = EventFilters(
        gyms=("pacific-pipe",),
        types=("vinyasa",),
        exact_type_match=True,
    )
    substring = EventFilters(gyms=("pacific-pipe",), types=("vinyasa",))

    assert [event.title for event in filter_events(events, exact)] == ["Vinyasa"]
    assert [event.title for event in filter_events(events, substring)] == [
        "Vinyasa",
        "Power Vinyasa",
    ]


def test_filter_bundle_roundtrips_hidden_and_off_groups():
    token = encode_filter_bundle(
        gyms=("pacific-pipe",),
        types=("vinyasa",),
        hidden_groups=("gym-events",),
        off_groups=("youth-programs",),
        no_gym_prefix=True,
    )
    filters, no_gym_prefix = decode_filter_bundle(token)
    assert filters.gyms == ("pacific-pipe",)
    assert filters.types == ("vinyasa",)
    assert filters.excluded_groups == ("gym-events", "youth-programs")
    assert filters.exact_type_match is True
    assert no_gym_prefix is True
