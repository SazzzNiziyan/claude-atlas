from __future__ import annotations

import os
from typing import Any, Protocol

import psycopg
from psycopg.rows import dict_row


class ReadOnlyCatalogRepository(Protocol):
    def search_tools(self, query: str, tool_type: str = "", limit: int = 10) -> list[dict[str, Any]]: ...
    def get_tool_details(self, slug: str) -> dict[str, Any] | None: ...
    def search_tutorials(self, query: str, module: str = "", difficulty: str = "", limit: int = 10) -> list[dict[str, Any]]: ...
    def get_tutorial(self, slug: str) -> dict[str, Any] | None: ...
    def search_workflows(self, query: str, limit: int = 10) -> list[dict[str, Any]]: ...
    def get_learning_path(self, slug: str) -> dict[str, Any] | None: ...
    def search_videos(self, query: str, difficulty: str = "", limit: int = 10) -> list[dict[str, Any]]: ...
    def get_video_details(self, slug: str) -> dict[str, Any] | None: ...


class PostgresReadOnlyRepository:
    """Executes strictly read-only SELECT queries inside READ ONLY transactions."""

    def __init__(self, database_url: str | None = None) -> None:
        # No default credentials: a missing DATABASE_URL is a configuration error.
        self.database_url = database_url or os.getenv("DATABASE_URL", "")

    def _query(self, sql: str, params: tuple[Any, ...]) -> list[dict[str, Any]]:
        if not self.database_url:
            raise RuntimeError("DATABASE_URL is not configured for the MCP server.")
        with psycopg.connect(self.database_url, row_factory=dict_row, connect_timeout=5) as conn:
            conn.execute("SET TRANSACTION READ ONLY")
            with conn.cursor() as cur:
                cur.execute(sql, params)
                return list(cur.fetchall())

    def search_tools(self, query: str, tool_type: str = "", limit: int = 10) -> list[dict[str, Any]]:
        capped_limit = max(1, min(limit, 25))
        like = f"%{query.strip()}%"
        if tool_type:
            return self._query(
                """
                SELECT t.slug, t.name, t.tool_type::text, t.tagline, t.pricing_model::text,
                       t.verification_status::text, t.website_url, t.official_url, t.repo_url, t.docs_url,
                       c.name AS category_name
                FROM tools t
                JOIN categories c ON c.id = t.category_id
                WHERE t.publication_status = 'published'
                  AND t.tool_type::text = %s
                  AND (t.name ILIKE %s OR t.tagline ILIKE %s OR t.description ILIKE %s)
                ORDER BY t.is_featured DESC, t.average_rating DESC
                LIMIT %s
                """,
                (tool_type, like, like, like, capped_limit),
            )
        return self._query(
            """
            SELECT t.slug, t.name, t.tool_type::text, t.tagline, t.pricing_model::text,
                   t.verification_status::text, t.website_url, t.official_url, t.repo_url, t.docs_url,
                   c.name AS category_name
            FROM tools t
            JOIN categories c ON c.id = t.category_id
            WHERE t.publication_status = 'published'
              AND (t.name ILIKE %s OR t.tagline ILIKE %s OR t.description ILIKE %s)
            ORDER BY t.is_featured DESC, t.average_rating DESC
            LIMIT %s
            """,
            (like, like, like, capped_limit),
        )

    def get_tool_details(self, slug: str) -> dict[str, Any] | None:
        rows = self._query(
            """
            SELECT t.slug, t.name, t.tool_type::text, t.tagline, t.description,
                   t.website_url, t.official_url, t.repo_url, t.docs_url, t.install_command,
                   t.config_snippet, t.pricing_model::text, t.verification_status::text,
                   t.evidence_summary, t.average_rating::float AS average_rating,
                   c.name AS category_name
            FROM tools t
            JOIN categories c ON c.id = t.category_id
            WHERE t.slug = %s AND t.publication_status = 'published'
            LIMIT 1
            """,
            (slug,),
        )
        if not rows:
            return None
        tool = rows[0]
        compat = self._query(
            "SELECT surface::text, status::text, notes FROM tool_compatibility tc JOIN tools t ON t.id = tc.tool_id WHERE t.slug = %s",
            (slug,),
        )
        versions = self._query(
            "SELECT version, changelog, released_at::text, is_latest FROM tool_versions tv JOIN tools t ON t.id = tv.tool_id WHERE t.slug = %s ORDER BY tv.released_at DESC",
            (slug,),
        )
        tool["compatibility"] = compat
        tool["versions"] = versions
        return tool

    def search_tutorials(
        self, query: str, module: str = "", difficulty: str = "", limit: int = 10
    ) -> list[dict[str, Any]]:
        capped_limit = max(1, min(limit, 25))
        like = f"%{query.strip()}%"
        conditions = ["(title ILIKE %s OR summary ILIKE %s)"]
        params: list[Any] = [like, like]
        if module:
            conditions.append("module::text = %s")
            params.append(module)
        if difficulty:
            conditions.append("difficulty::text = %s")
            params.append(difficulty)
        params.append(capped_limit)
        where_clause = " AND ".join(conditions)
        return self._query(
            f"""
            SELECT slug, sanity_document_id, content_type::text, module::text,
                   title, summary, difficulty::text, estimated_minutes
            FROM tutorials_metadata
            WHERE {where_clause}
            ORDER BY is_featured DESC, published_at DESC NULLS LAST
            LIMIT %s
            """,
            tuple(params),
        )

    def get_tutorial(self, slug: str) -> dict[str, Any] | None:
        rows = self._query(
            """
            SELECT slug, sanity_document_id, content_type::text, module::text,
                   title, summary, difficulty::text, estimated_minutes, published_at::text
            FROM tutorials_metadata
            WHERE slug = %s
            LIMIT 1
            """,
            (slug,),
        )
        return rows[0] if rows else None

    def search_workflows(self, query: str, limit: int = 10) -> list[dict[str, Any]]:
        return self.search_tools(query=query, tool_type="workflow", limit=limit)

    def get_learning_path(self, slug: str) -> dict[str, Any] | None:
        rows = self._query(
            """
            SELECT slug, sanity_document_id, content_type::text, module::text,
                   title, summary, difficulty::text, estimated_minutes
            FROM tutorials_metadata
            WHERE slug = %s AND content_type = 'learning_path'
            LIMIT 1
            """,
            (slug,),
        )
        return rows[0] if rows else None

    def search_videos(self, query: str, difficulty: str = "", limit: int = 10) -> list[dict[str, Any]]:
        capped = max(1, min(limit, 25))
        like = f"%{query.strip()}%"
        conditions = [
            "v.publication_status = 'published'",
            "v.review_status = 'approved'",
            "(v.title ILIKE %s OR v.description ILIKE %s OR v.why_useful ILIKE %s)",
        ]
        params: list[Any] = [like, like, like]
        if difficulty:
            conditions.append("v.difficulty::text = %s")
            params.append(difficulty)
        params.append(capped)
        return self._query(
            f"""
            SELECT v.slug, v.youtube_video_id, v.canonical_url, v.title,
                   v.difficulty::text, v.why_useful, vc.name AS channel_name
            FROM videos v
            JOIN video_channels vc ON vc.id = v.channel_id
            WHERE {' AND '.join(conditions)}
            ORDER BY v.popularity_score DESC
            LIMIT %s
            """,
            tuple(params),
        )

    def get_video_details(self, slug: str) -> dict[str, Any] | None:
        rows = self._query(
            """
            SELECT v.slug, v.youtube_video_id, v.canonical_url, v.title, v.description,
                   v.why_useful, v.difficulty::text, v.duration_label, v.published_at::text,
                   v.availability_status::text, v.embedding_allowed, vc.name AS channel_name,
                   vc.channel_url
            FROM videos v
            JOIN video_channels vc ON vc.id = v.channel_id
            WHERE v.slug = %s AND v.publication_status = 'published'
            LIMIT 1
            """,
            (slug,),
        )
        return rows[0] if rows else None
