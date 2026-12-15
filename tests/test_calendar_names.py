from touchstonecal.filters import EventFilters, calendar_name_for_filters


def test_single_gym_calendar_name():
    assert calendar_name_for_filters(EventFilters(gyms=("pacific-pipe",))) == "Pacific Pipe Calendar"
    assert calendar_name_for_filters(EventFilters(gyms=("ironworks",))) == "Ironworks Calendar"


def test_combined_calendar_name():
    assert calendar_name_for_filters(EventFilters()) == "Touchstone Calendar"
    assert (
        calendar_name_for_filters(EventFilters(gyms=("pacific-pipe", "ironworks")))
        == "Touchstone Calendar"
    )
