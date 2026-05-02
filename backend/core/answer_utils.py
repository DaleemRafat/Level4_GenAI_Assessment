"""Answer normalization helpers used by quiz evaluation."""

import re


def normalize_answer(value: str) -> str:
    """Normalize free-form answer text before correctness checks."""
    text = (value or "").strip().lower()
    text = re.sub(r"\s+", " ", text)

    tf_aliases = {
        "t": "true",
        "f": "false",
        "yes": "true",
        "no": "false",
    }
    if text in tf_aliases:
        return tf_aliases[text]

    # Accept either `A` or `A) ...` for MCQ style options.
    choice = re.match(r"^([a-d])[\)\.:\-\s].*$", text)
    if choice:
        return choice.group(1)

    # Remove punctuation to avoid tiny formatting mismatches.
    return re.sub(r"[^a-z0-9 ]", "", text)
