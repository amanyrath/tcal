from touchstonecal.api import CalendarEvent
from touchstonecal.config import GYM_PRESETS
from touchstonecal.ical import events_to_ics, gym_ics_code


def _event(gym_key: str, title: str = "Vinyasa") -> CalendarEvent:
    gym = GYM_PRESETS[gym_key]
    return CalendarEvent(
        uid=f"uid-{gym_key}",
        title=title,
        start_local="2026-12-16 12:00:00",
        end_local="2026-12-16 13:00:00",
        description="",
        capacity=None,
        instructor=None,
        session_sequence=1,
        session_count=1,
        plan_id="",
        plan_slug=None,
        button_text=None,
        summary=None,
        source_url=gym.calendar_url,
        gym_name=gym.name,
        gym_short_name=gym.short_name,
        gym_key=gym.key,
        event_type=title,
        timezone=gym.timezone,
        location=gym.location,
        background_color=None,
        text_color=None,
    )


def test_gym_ics_codes():
    assert gym_ics_code("pacific-pipe") == "PP"
    assert gym_ics_code("ironworks") == "IW"
    assert gym_ics_code("gwpower-co") == "GW"


def test_combined_feed_uses_short_prefix():
    ics = events_to_ics(
        [_event("pacific-pipe"), _event("ironworks"), _event("gwpower-co")],
        calendar_name="Touchstone Calendar",
        prefix_gym=True,
    )
    assert "SUMMARY:[PP] Vinyasa" in ics
    assert "SUMMARY:[IW] Vinyasa" in ics
    assert "SUMMARY:[GW] Vinyasa" in ics
    assert "[Pacific Pipe]" not in ics
    assert "[Ironworks]" not in ics


def test_gym_feed_omits_prefix():
    ics = events_to_ics(
        [_event("pacific-pipe")],
        calendar_name="Pacific Pipe Calendar",
        prefix_gym=False,
    )
    assert "SUMMARY:Vinyasa" in ics
    assert "[PP]" not in ics
