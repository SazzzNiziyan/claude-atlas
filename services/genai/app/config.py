from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Database & Cache
    database_url: str = Field(
        default="postgresql://claude_atlas:change_me_in_production@localhost:5432/claude_atlas"
    )
    redis_url: str = Field(default="redis://localhost:6379/0")

    # Chat / LLM: OpenRouter (OpenAI-compatible API)
    openrouter_api_key: str = Field(default="")
    openrouter_base_url: str = Field(default="https://openrouter.ai/api/v1")
    primary_chat_model: str = Field(default="openai/gpt-oss-120b:free")
    fast_chat_model: str = Field(default="openai/gpt-oss-20b:free")
    llm_timeout_seconds: float = Field(default=60.0, gt=0)
    llm_max_retries: int = Field(default=2, ge=0, le=5)

    # Embeddings: Google Gemini
    gemini_api_key: str = Field(default="")
    embedding_model: str = Field(default="gemini-embedding-001")
    # Must equal the pgvector column the service reads and writes
    # (document_chunks.embedding_768, migration 0012); validated before use.
    embedding_dimensions: int = Field(default=768)
    embedding_timeout_seconds: float = Field(default=30.0, gt=0)
    embedding_max_retries: int = Field(default=3, ge=0, le=5)

    # LangSmith
    langsmith_tracing: bool = Field(default=True)
    langsmith_api_key: str = Field(default="")
    langsmith_project: str = Field(default="claude-atlas")

    # Internal Auth — no default: when unset, every internal endpoint rejects requests.
    internal_service_token: str = Field(default="")

    # Guardrails & Cost Controls
    daily_ai_budget_usd: float = Field(default=25.0)
    max_requests_per_minute: int = Field(default=30)
    max_context_tokens: int = Field(default=12000)
    max_output_tokens: int = Field(default=2048)
    allowed_discovery_domains: str = Field(
        default="github.com,modelcontextprotocol.io,docs.anthropic.com,www.npmjs.com,pypi.org,www.youtube.com,youtube.com,youtu.be"
    )

    # YouTube Research & Video Learning Hub
    youtube_api_key: str = Field(default="")
    youtube_cache_ttl_seconds: int = Field(default=3600)

    @property
    def has_youtube_api(self) -> bool:
        return bool(self.youtube_api_key.strip())

    @property
    def allowed_domains_list(self) -> list[str]:
        return [
            d.strip().lower()
            for d in self.allowed_discovery_domains.split(",")
            if d.strip()
        ]

    @property
    def has_openrouter(self) -> bool:
        return bool(self.openrouter_api_key.strip())

    @property
    def has_gemini(self) -> bool:
        return bool(self.gemini_api_key.strip())

    @property
    def has_langsmith(self) -> bool:
        return bool(self.langsmith_api_key.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
