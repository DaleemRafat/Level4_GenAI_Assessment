from core.adaptive_engine import (
    classify_mastery,
    suggest_difficulty,
    compute_session_mastery_delta,
)


def test_classify_mastery_threshold_boundaries():
    assert classify_mastery(0.39) == "weak"
    assert classify_mastery(0.40) == "learning"
    assert classify_mastery(0.70) == "improving"
    assert classify_mastery(0.90) == "mastered"


def test_suggest_difficulty_balances_mastery_and_recent_window():
    assert suggest_difficulty(0.20, [False, False, False]) == "easy"
    assert suggest_difficulty(0.55, [True, False, True, False]) == "medium"
    assert suggest_difficulty(0.92, [True, True, True]) == "hard"


def test_compute_session_mastery_delta_weights_difficulty():
    responses = [
        {"concept_id": 1, "is_correct": True, "difficulty_level": "easy"},
        {"concept_id": 1, "is_correct": False, "difficulty_level": "hard"},
        {"concept_id": 2, "is_correct": True, "difficulty_level": "medium"},
    ]
    deltas = compute_session_mastery_delta(responses)

    assert set(deltas.keys()) == {1, 2}
    assert deltas[2] == 1.0
    assert deltas[1] < 0
