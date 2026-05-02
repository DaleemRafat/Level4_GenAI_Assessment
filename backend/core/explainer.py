"""
Concept explainer with 5 learning styles + multi-turn chat support.
Uses Gemini Pro for explanations (with flash-lite fallback), Flash for chat.
"""
import logging
import re
import time
from typing import Optional

import google.generativeai as genai
from google.api_core.exceptions import ResourceExhausted

from config import settings
from core.concept_extractor import similarity_search

logger = logging.getLogger(__name__)

genai.configure(api_key=settings.GOOGLE_API_KEY)
_pro_model = genai.GenerativeModel(settings.GEMINI_PRO_MODEL)
_flash_model = genai.GenerativeModel(settings.GEMINI_FLASH_MODEL)


def _parse_retry_delay(exc: ResourceExhausted) -> float:
    """Extract retry delay seconds from the gRPC error metadata, default 65s."""
    try:
        for detail in exc.errors:
            if hasattr(detail, "retry_delay"):
                return float(detail.retry_delay.seconds) + 5
    except Exception:
        pass
    m = re.search(r"retry in (\d+(?:\.\d+)?)", str(exc), re.IGNORECASE)
    return float(m.group(1)) + 5 if m else 65.0


def _generate_explanation(prompt: str) -> str:
    """
    Try the pro model first; on ResourceExhausted fall back to flash-lite.
    Raises ResourceExhausted only if both models are exhausted.
    """
    for model, label in [(_pro_model, "pro"), (_flash_model, "flash")]:
        try:
            response = model.generate_content(
                prompt,
                generation_config=genai.GenerationConfig(temperature=0.6),
            )
            # Safely access text — may raise ValueError if response is blocked
            if not response.candidates:
                raise ValueError("Gemini returned no candidates (possibly blocked by safety filters)")
            return response.text
        except ResourceExhausted as exc:
            wait = _parse_retry_delay(exc)
            logger.warning("Gemini %s model exhausted. Trying fallback... (retry in %.0fs)", label, wait)
            if label == "flash":  # Both exhausted
                raise
            # Try flash-lite immediately without waiting
            continue
    raise RuntimeError("All Gemini models exhausted")

# Learning style prompts

STYLE_PROMPTS = {
    "simple": """Explain this concept as if talking to a curious 12-year-old.
Use simple language, everyday analogies, and a friendly tone.
Avoid jargon. Keep it short and memorable.
Be warm, curious, and encouraging so the learner feels capable.""",

    "technical": """Provide a precise, formal explanation suitable for an advanced student or professional.
Use proper terminology, include formal definitions, and reference any relevant theories or frameworks.
Be thorough and technically accurate.
The learner wants precision, so do not oversimplify.""",

    "visual": """Let's map this out visually.
Explain this concept using visual descriptions.
Describe it as if creating a diagram, chart, or infographic:
- Use bullet points and structured layouts
- Describe relationships with arrows: A → B → C
- Use tables to compare things side by side
- Draw ASCII representations where helpful
Help the learner 'see' the concept mentally.""",

    "auditory": """Explain this concept in a way that is easy to remember when spoken aloud.
- Create a memorable acronym or mnemonic
- Use rhythm and repetition
- Summarize with a catchy one-liner or rhyme
- Explain it like a story or narrative
Keep it conversational, like explaining it over coffee.
Make it stick in the mind like a song.""",

    "kinesthetic": """Explain this concept through hands-on, practical experience.
- Give a step-by-step exercise or lab the learner can actually do
- Provide a real-world scenario where they apply this concept
- Include concrete examples they can touch, build, or manipulate
- Suggest follow-up projects or challenges
Lead with a real-world scenario they can try right away.
Make learning active and experiential.""",
}


def explain_concept(
    concept: dict,
    document_id: int,
    learning_style: str = "simple",
    extra_context: Optional[str] = None,
) -> str:
    """
    Generate a rich explanation for a concept in the requested learning style.
    Returns markdown-formatted text.
    """
    style_guide = STYLE_PROMPTS.get(learning_style, STYLE_PROMPTS["simple"])

    # Fetch relevant context from the document
    context_chunks = similarity_search(document_id, concept["name"], k=4)
    doc_context = "\n\n".join(context_chunks) if context_chunks else concept["description"]

    if extra_context:
        doc_context += f"\n\nAdditional context:\n{extra_context}"

    prompt = f"""You are an expert tutor explaining a concept to a student.

CONCEPT: {concept['name']}
DIFFICULTY LEVEL: {concept['difficulty']} / 5
TOPIC TAGS: {', '.join(concept.get('topic_tags', []))}

LEARNING STYLE GUIDE:
{style_guide}

DOCUMENT CONTEXT:
{doc_context[:4000]}

Now explain the concept **"{concept['name']}"** following the style guide above.
Format your response in clean Markdown with headers, bullet points, and code blocks where appropriate.
End with a "Key Takeaway" section (1–2 sentences)."""

    return _generate_explanation(prompt)


class ConceptChat:
    """
    Stateful multi-turn chat for follow-up questions about a concept.
    Maintains message history using Gemini's native chat API.
    """

    def __init__(self, concept: dict, document_id: int, learning_style: str = "simple"):
        self.concept = concept
        self.document_id = document_id
        self.learning_style = learning_style
        self._history: list[dict] = []

        # System context injected as first user+model turn
        style_guide = STYLE_PROMPTS.get(learning_style, STYLE_PROMPTS["simple"])
        context_chunks = similarity_search(document_id, concept["name"], k=3)
        doc_context = "\n\n".join(context_chunks) if context_chunks else concept["description"]

        system_ctx = (
            f"You are a helpful tutor. The student is studying: **{concept['name']}**.\n"
            f"Always respond in the '{learning_style}' style: {style_guide}\n\n"
            f"Relevant material:\n{doc_context[:3000]}"
        )
        self._history = [
            {"role": "user", "parts": [system_ctx]},
            {"role": "model", "parts": ["Understood! I'm ready to help you understand this concept. What would you like to know?"]},
        ]

    def chat(self, user_message: str) -> str:
        """Send a follow-up message and return the assistant's response."""
        chat_session = _flash_model.start_chat(history=self._history)
        response = chat_session.send_message(user_message)
        # Update history
        self._history.append({"role": "user", "parts": [user_message]})
        self._history.append({"role": "model", "parts": [response.text]})
        return response.text

    def get_history(self) -> list[dict]:
        """Return chat history as [{role, content}] for frontend."""
        return [
            {"role": m["role"], "content": m["parts"][0]}
            for m in self._history[2:]  # Skip system preamble
        ]


def explain_wrong_answer(
    question_text: str,
    user_answer: str,
    correct_answer: str,
    concept_name: str,
    explanation: str,
) -> str:
    """Generate a personalized correction when a student answers incorrectly."""
    prompt = f"""A student answered a quiz question incorrectly. Help them understand their mistake.

QUESTION: {question_text}
STUDENT'S ANSWER: {user_answer}
CORRECT ANSWER: {correct_answer}
CONCEPT: {concept_name}
ORIGINAL EXPLANATION: {explanation}

In 2–3 sentences:
1. Acknowledge what they might have been thinking
2. Clearly explain why the correct answer is right
3. Give a memorable tip to remember it next time

Use encouraging, supportive language."""

    response = _flash_model.generate_content(
        prompt,
        generation_config=genai.GenerationConfig(temperature=0.5),
    )
    return response.text
