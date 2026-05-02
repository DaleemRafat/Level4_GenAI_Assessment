from core.answer_utils import normalize_answer


def test_normalize_answer_handles_case_spacing_and_punctuation():
    assert normalize_answer("  Newton's 2nd Law! ") == "newtons 2nd law"


def test_normalize_answer_handles_true_false_aliases():
    assert normalize_answer("T") == "true"
    assert normalize_answer("no") == "false"


def test_normalize_answer_handles_mcq_prefixes():
    assert normalize_answer("A") == "a"
    assert normalize_answer("A) Option text") == "a"
    assert normalize_answer("c. momentum") == "c"
