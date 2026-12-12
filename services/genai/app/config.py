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

    # LLM & Embedding Providers
    anthropic_api_key: str = Field(default="")
    openai_api_key: str = Field(default="")
    embedding_model: str = Field(default="text-embedding-3-small")
    embedding_dimensions: int = Field(default=1536)
    primary_chat_model: str = Field(default="claude-sonnet-4-5-20250929")
    fast_chat_model: str = Field(default="claude-haiku-4-5-20251001")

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
    def has_anthropic(self) -> bool:
        return bool(self.anthropic_api_key.strip())

    @property
    def has_openai(self) -> bool:
        return bool(self.openai_api_key.strip())

    @property
    def has_langsmith(self) -> bool:
        return bool(self.langsmith_api_key.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
