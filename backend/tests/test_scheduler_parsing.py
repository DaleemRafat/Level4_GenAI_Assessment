import pytest

from core.schedule_parser import parse_schedule_payload


def test_parse_schedule_payload_accepts_plain_json_array():
    raw = '[{"day": 1, "tasks": []}]'
    parsed = parse_schedule_payload(raw)
    assert isinstance(parsed, list)
    assert parsed[0]["day"] == 1


def test_parse_schedule_payload_accepts_fenced_json():
    raw = '```json\n[{"day": 1, "tasks": []}]\n```'
    parsed = parse_schedule_payload(raw)
    assert parsed[0]["day"] == 1


def test_parse_schedule_payload_salvages_wrapped_content():
    raw = 'Here is your schedule:\n[{"day": 1, "tasks": []}]\nGood luck!'
    parsed = parse_schedule_payload(raw)
    assert parsed[0]["day"] == 1


def test_parse_schedule_payload_raises_for_non_array_payload():
    with pytest.raises(ValueError):
        parse_schedule_payload('{"day": 1}')
