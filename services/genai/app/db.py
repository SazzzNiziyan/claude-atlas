from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager

import psycopg
from pgvector.psycopg import register_vector
from psycopg.rows import dict_row

from app.config import get_settings


@contextmanager
def get_db_connection() -> Iterator[psycopg.Connection]:
    """Open a psycopg connection with dict_row and pgvector codec registered."""
    settings = get_settings()
    conn = psycopg.connect(settings.database_url, row_factory=dict_row, connect_timeout=5)
    try:
        register_vector(conn)
        yield conn
    finally:
        conn.close()
