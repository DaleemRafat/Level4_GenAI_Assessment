"""
Generates quiz questions using Gemini Flash (fast + cost-effective).
Supports MCQ, True/False, Short Answer, and Fill-in-the-blank.
"""
import json
import random
import re

import google.generativeai as genai

from config import settings
from core.concept_extractor import similarity_search

genai.configure(api_key=settings.GOOGLE_API_KEY)
_flash_model = genai.GenerativeModel(settings.GEMINI_FLASH_MODEL)

QUESTION_TYPES = ["mcq", "true_false", "short_answer", "fill_blank"]

_DIFFICULTY_INSTRUCTION = {
    "easy": "Write a straightforward question testing basic recall or recognition.",
    "medium": "Write a moderately challenging question requiring understanding and application.",
    "hard": "Write a challenging question requiring analysis, synthesis, or evaluation.",
}


def _parse_question_json(raw: str) -> dict:
    """Strip code fences and parse JSON robustly."""
    raw = raw.strip()
    raw = re.sub(r"^```(?:json)?\s*", "", raw)
    raw = re.sub(r"\s*```$", "", raw)
    return json.loads(raw)


def generate_question(
    concept: dict,
    document_id: int,
    question_type: str = "mcq",
    difficulty: str = "medium",
) -> dict:
    """
    Generate a single question for a concept.
    Returns:
        {
            question_text, question_type, options (list),
            correct_answer, explanation, difficulty_level
        }
    """
    # Fetch relevant context from ChromaDB
    context_chunks = similarity_search(document_id, concept["name"], k=3)
    context = "\n\n".join(context_chunks) if context_chunks else concept["description"]

    diff_instruction = _DIFFICULTY_INSTRUCTION.get(difficulty, _DIFFICULTY_INSTRUCTION["medium"])

    if question_type == "mcq":
        format_instructions = """Return JSON:
{
  "question_text": "...",
  "question_type": "mcq",
  "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
  "correct_answer": "A) ...",
  "explanation": "..."
}"""
    elif question_type == "true_false":
        format_instructions = """Return JSON:
{
  "question_text": "...",
  "question_type": "true_false",
  "options": ["True", "False"],
  "correct_answer": "True",
  "explanation": "..."
}"""
    elif question_type == "short_answer":
        format_instructions = """Return JSON:
{
  "question_text": "...",
  "question_type": "short_answer",
  "options": [],
  "correct_answer": "...",
  "explanation": "..."
}"""
    else:  # fill_blank
        format_instructions = """Return JSON with a sentence where the key term is replaced by ___:
{
  "question_text": "Complete: ___ is ...",
  "question_type": "fill_blank",
  "options": [],
  "correct_answer": "term",
  "explanation": "..."
}"""

    prompt = f"""You are an expert exam-question writer.

CONCEPT: {concept['name']}
DESCRIPTION: {concept['description']}
DIFFICULTY: {difficulty} — {diff_instruction}

STUDY CONTEXT:
{context[:3000]}

Generate ONE {question_type.replace('_', ' ')} question about this concept.
{format_instructions}

Return ONLY the JSON object, no other text."""

    response = _flash_model.generate_content(
        prompt,
        generation_config=genai.GenerationConfig(
            temperature=0.7,
            response_mime_type="application/json",
        ),
    )
    result = _parse_question_json(response.text)
    result["difficulty_level"] = difficulty
    result["concept_id"] = concept["id"]
    return result


def generate_quiz(
    concepts: list[dict],
    document_id: int,
    question_count: int = 10,
    question_types: list[str] | None = None,
    difficulty_mode: str = "adaptive",
    mastery_scores: dict[int, float] | None = None,
) -> list[dict]:
    """
    Generate a full quiz session.
    - difficulty_mode: 'easy' | 'medium' | 'hard' | 'adaptive' | 'mixed'
    - mastery_scores: {concept_id: mastery_score} for adaptive mode
    """
    if not concepts:
        return []

    question_types = question_types or QUESTION_TYPES
    mastery_scores = mastery_scores or {}

    # Select concepts (weighted by low mastery for adaptive)
    if difficulty_mode == "adaptive" and mastery_scores:
        weights = [max(0.1, 1.0 - mastery_scores.get(c["id"], 0)) for c in concepts]
        total = sum(weights)
        weights = [w / total for w in weights]
        selected = random.choices(concepts, weights=weights, k=min(question_count, len(concepts)))
    else:
        selected = random.sample(concepts, k=min(question_count, len(concepts)))
        # If fewer concepts than q_count, repeat
        while len(selected) < question_count:
            selected += random.sample(concepts, k=min(question_count - len(selected), len(concepts)))
        selected = selected[:question_count]

    questions = []
    for concept in selected:
        q_type = random.choice(question_types)
        if difficulty_mode == "adaptive":
            mastery = mastery_scores.get(concept["id"], 0)
            if mastery < 0.3:
                diff = "easy"
            elif mastery < 0.7:
                diff = "medium"
            else:
                diff = "hard"
        elif difficulty_mode == "mixed":
            diff = random.choice(settings.DIFFICULTY_LEVELS)
        else:
            diff = difficulty_mode if difficulty_mode in settings.DIFFICULTY_LEVELS else "medium"

        try:
            q = generate_question(concept, document_id, q_type, diff)
            questions.append(q)
        except Exception as e:
            # Skip failed questions gracefully
            continue

    return questions
