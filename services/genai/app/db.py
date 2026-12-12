from __future__ import annotations

import atexit
import threading
from collections.abc import Iterator
from contextlib import contextmanager

import psycopg
from pgvector.psycopg import register_vector
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from app.config import get_settings

_pool: ConnectionPool | None = None
_pool_lock = threading.Lock()


def _configure(conn: psycopg.Connection) -> None:
    register_vector(conn)


def _get_pool() -> ConnectionPool:
    global _pool
    if _pool is None:
        with _pool_lock:
            if _pool is None:
                _pool = ConnectionPool(
                    get_settings().database_url,
                    min_size=1,
                    max_size=10,
                    timeout=5,
                    kwargs={"row_factory": dict_row, "connect_timeout": 5},
                    configure=_configure,
                    open=True,
                )
                atexit.register(_pool.close)
    return _pool


@contextmanager
def get_db_connection() -> Iterator[psycopg.Connection]:
    """Borrow a pooled psycopg connection (dict_row rows, pgvector codec registered).

    Callers commit explicitly; anything left uncommitted is rolled back when the
    connection is returned to the pool, matching the previous close-without-commit
    behaviour.
    """
    pool = _get_pool()
    conn = pool.getconn()
    try:
        yield conn
    finally:
        # Unlike pool.connection(), never auto-commit: discard anything the caller
        # did not commit explicitly, exactly as closing a plain connection did.
        if not conn.closed and conn.info.transaction_status != psycopg.pq.TransactionStatus.IDLE:
            conn.rollback()
        pool.putconn(conn)
