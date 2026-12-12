# KNOWN_LIMITATIONS.md

Honest tracking of architectural constraints, environment blockers, and known limitations.

## Environment & External Verification Status (Initial)
- **Docker Desktop Daemon**: Not running in the local development environment at setup time; `docker-compose.yml` and Dockerfiles will be validated structurally, while live container startup requires starting Docker Desktop.
- **External Credentials (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `LANGSMITH_API_KEY`, `SANITY_API_TOKEN`)**: Not configured in local environment variables. All integrations are implemented against real official SDKs/APIs with strict error handling and configuration documentation; live external API calls will be explicitly marked as blocked pending credentials rather than mocked as passing.
- **Local PostgreSQL & Redis Daemons**: No native `psql` or `redis-server` binary is installed on host PATH; full DB migration and Redis worker integration tests require running Postgres+pgvector and Redis (e.g., via `docker compose up -d postgres redis`).
