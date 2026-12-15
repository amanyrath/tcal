from touchstonecal.api import (
    booking_opens_at_local,
    uses_standard_booking_window,
)


def test_booking_opens_24h_before_start():
    assert booking_opens_at_local("2026-12-15 06:30:00") == "2026-12-14 06:30:00"
    assert booking_opens_at_local("2026-12-15 17:00:00") == "2026-12-14 17:00:00"


def test_standard_booking_window_yoga_and_fitness_only():
    assert uses_standard_booking_window("yoga-classes")
    assert uses_standard_booking_window("fitness-classes")
    assert not uses_standard_booking_window("gym-events")
    assert not uses_standard_booking_window("intro-to-climbing")
    assert not uses_standard_booking_window(None)
