"""Central configuration — all tuneable constants live here."""
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Gemini models
    GOOGLE_API_KEY: str = ""
    # Use pro for heavy reasoning; flash for fast generation
    GEMINI_PRO_MODEL: str = "gemini-2.5-flash"
    GEMINI_FLASH_MODEL: str = "gemini-2.5-flash-lite"
    GEMINI_EMBED_MODEL: str = "models/gemini-embedding-001"

    # Paths
    BASE_DIR: Path = Path(__file__).parent.parent
    DATA_DIR: Path = BASE_DIR / "data"
    DB_PATH: Path = DATA_DIR / "study_buddy.db"
    CHROMA_DB_PATH: str = str(BASE_DIR / "data" / "chroma_db")

    # CORS
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    # Document chunking
    CHUNK_SIZE: int = 1000
    CHUNK_OVERLAP: int = 200
    MAX_CONCEPTS_PER_DOC: int = 30

    # Adaptive learning thresholds
    MASTERY_THRESHOLD_WEAK: float = 0.40    # < 40 % → weak
    MASTERY_THRESHOLD_MEDIUM: float = 0.70  # 40-70 % → improving
    MASTERY_THRESHOLD_STRONG: float = 0.90  # > 90 % → mastered

    # SM-2 spaced repetition
    SM2_INITIAL_EF: float = 2.5
    SM2_MIN_EF: float = 1.3

    # Quiz defaults
    DEFAULT_QUIZ_LENGTH: int = 10
    DIFFICULTY_LEVELS: list[str] = ["easy", "medium", "hard"]

    # Upload limits
    MAX_UPLOAD_MB: int = 20


settings = Settings()
