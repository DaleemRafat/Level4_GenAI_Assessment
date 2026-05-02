"""
Adaptive engine — selects the next question difficulty based on recent performance.
Also provides mastery classification helpers.
"""

MASTERY_THRESHOLD_WEAK = 0.40
MASTERY_THRESHOLD_MEDIUM = 0.70
MASTERY_THRESHOLD_STRONG = 0.90


def classify_mastery(score: float) -> str:
    """Map a 0‒1 mastery score to a human label."""
    if score >= MASTERY_THRESHOLD_STRONG:
        return "mastered"
    elif score >= MASTERY_THRESHOLD_MEDIUM:
        return "improving"
    elif score >= MASTERY_THRESHOLD_WEAK:
        return "learning"
    else:
        return "weak"


def suggest_difficulty(mastery_score: float, recent_correct: list[bool]) -> str:
    """
    Suggest the next question difficulty.
    recent_correct: last N answers (True/False), newest last.
    """
    # Keep the window short so difficulty responds quickly during a quiz.
    window = recent_correct[-3:] if recent_correct else []
    accuracy = sum(window) / len(window) if window else 0.5

    # Favor long-term mastery slightly over very recent performance.
    blended = 0.65 * mastery_score + 0.35 * accuracy

    if blended < 0.35:
        return "easy"
    elif blended < 0.70:
        return "medium"
    else:
        return "hard"


def compute_session_mastery_delta(responses: list[dict]) -> dict[int, float]:
    """
    Given a list of quiz response dicts, compute per-concept net mastery delta.
    Returns {concept_id: delta} where delta is in [-1, 1].
    """
    concept_results: dict[int, list[tuple[bool, str]]] = {}
    for r in responses:
        cid = r["concept_id"]
        if cid not in concept_results:
            concept_results[cid] = []
        concept_results[cid].append((bool(r["is_correct"]), r["difficulty_level"]))

    weight_map = {"easy": 0.5, "medium": 1.0, "hard": 1.5}
    deltas = {}
    for cid, answers in concept_results.items():
        total_weight = sum(weight_map.get(d, 1.0) for _, d in answers)
        earned = sum(weight_map.get(d, 1.0) for ok, d in answers if ok)
        deltas[cid] = (earned - (total_weight - earned)) / max(total_weight, 1)
    return deltas


def rank_concepts_for_study(
    concepts: list[dict],
    mastery_data: list[dict],
) -> list[dict]:
    """
    Return concepts sorted by study priority (weakest first).
    Annotates each concept with mastery_score and mastery_label.
    """
    mastery_map = {m["concept_id"]: m for m in mastery_data}
    annotated = []
    for c in concepts:
        mastery = mastery_map.get(c["id"], {})
        score = mastery.get("mastery_score", 0.0)
        annotated.append({
            **c,
            "mastery_score": score,
            "mastery_label": classify_mastery(score),
            "next_review_date": mastery.get("next_review_date"),
            "interval_days": mastery.get("interval_days", 1),
        })
    # Sort: weak first, then by difficulty ascending (start easy)
    annotated.sort(key=lambda x: (x["mastery_score"], x["difficulty"]))
    return annotated
