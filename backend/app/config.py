from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Database
    postgres_host: str = "localhost"
    postgres_port: int = 5432
    postgres_db: str = "aigateway"
    postgres_user: str = "aigateway"
    postgres_password: str

    # Redis — DB indexes: 0=cache, 1=broker, 2=results (see PLAN.md §8.1)
    redis_cache_url: str = "redis://localhost:6379/0"
    redis_broker_url: str = "redis://localhost:6379/1"
    redis_result_url: str = "redis://localhost:6379/2"

    # Crypto
    encryption_key: str
    encryption_key_version: int = 1

    # Auth
    jwt_secret: str

    # Google OAuth (required from Task 1.5; blank disables OAuth routes)
    google_oauth_client_id: str = ""
    google_oauth_client_secret: str = ""
    google_workspace_domain: str = ""

    # LLM endpoints
    llm_primary_url: str = "http://llamacpp-primary:8080"
    llm_primary_model: str = "qwen2.5-14b-local"
    llm_embed_url: str = "http://llamacpp-embed:8081"

    # Local LLM reliability knobs (override via env; defaults match previous hardcoded values)
    llm_connect_timeout: float = 10.0   # seconds to establish TCP + TLS
    llm_read_timeout: float = 120.0     # seconds waiting for streaming tokens
    llm_connect_retries: int = 3        # connect-phase retries before giving up

    # External APIs (Phase 2+)
    anthropic_api_key: str = ""
    openai_api_key: str = ""
    google_api_key: str = ""
    perplexity_api_key: str = ""

    # S3 / Garage (Phase 3+)
    s3_endpoint: str = "http://garage:3900"
    s3_access_key: str = ""
    s3_secret_key: str = ""
    s3_bucket: str = "aigateway-files"
    s3_region: str = "garage"

    # Cookie settings — set cookie_secure=False only for local HTTP dev
    cookie_domain: str = ""    # e.g. ".company.local" for cross-subdomain sharing
    cookie_secure: bool = True

    # CORS — frontend origins allowed to send credentialed requests
    # Override via CORS_ORIGINS env var as a JSON array string
    cors_origins: list[str] = [
        "https://chat.decomplica.tech",
        "https://admin.decomplica.tech",
    ]

    # Override the auto-detected OAuth callback URL.
    # Needed because Starlette url_for() produces http:// when behind Caddy's TLS termination.
    # Set to the full public HTTPS URL, e.g. https://api.decomplica.tech/auth/google/callback
    google_redirect_uri: str = ""

    @property
    def database_url(self) -> str:
        return (
            f"postgresql+asyncpg://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
