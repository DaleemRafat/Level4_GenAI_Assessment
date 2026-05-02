"""Parsing helpers for schedule JSON returned by the model."""

import json
import re


def parse_schedule_payload(raw: str) -> list[dict]:
    """Parse model output into a schedule list with a safe fallback."""
    cleaned = re.sub(r"^```(?:json)?\s*", "", raw.strip())
    cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        data = json.loads(cleaned)
        if isinstance(data, list):
            return data
    except json.JSONDecodeError:
        pass

    # Some responses include prose around JSON; salvage the first array block.
    start = cleaned.find("[")
    end = cleaned.rfind("]")
    if start != -1 and end != -1 and start < end:
        sliced = cleaned[start : end + 1]
        data = json.loads(sliced)
        if isinstance(data, list):
            return data

    raise ValueError("Could not parse schedule JSON from model response")
