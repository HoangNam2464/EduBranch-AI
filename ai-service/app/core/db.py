"""
EduBranch AI — Shared PostgreSQL asyncpg Connection Pool (Spec 020 / AI-A06).

Manages a shared asyncpg.Pool with pgvector codec initialization across FastAPI
lifespan startup/shutdown AND standalone pytest event loops, cleanly handling
event-loop transitions or dynamic DSN overrides without cross-loop errors.
"""

from __future__ import annotations

import asyncio
from typing import Any

import asyncpg
from pgvector.asyncpg import register_vector

from app.core.config import settings
from app.core.logging import logger

_pool: asyncpg.Pool | None = None
_pool_loop: asyncio.AbstractEventLoop | None = None
_pool_dsn: str | None = None
_pool_lock: asyncio.Lock | None = None
_pool_lock_loop: asyncio.AbstractEventLoop | None = None


def _get_loop_lock(loop: asyncio.AbstractEventLoop) -> asyncio.Lock:
    global _pool_lock, _pool_lock_loop
    if _pool_lock is None or _pool_lock_loop is not loop:
        _pool_lock = asyncio.Lock()
        _pool_lock_loop = loop
    return _pool_lock


async def _init_connection(conn: asyncpg.Connection) -> None:
    """Initialize pgvector type codec on every pooled PostgreSQL connection."""
    try:
        await register_vector(conn)
    except Exception as exc:
        logger.warning("pgvector_codec_init_warning", error=str(exc))


def _discard_stale_pool_Sync(stale_pool: asyncpg.Pool) -> None:
    """Best-effort synchronous termination when a previous test event loop was already closed."""
    try:
        stale_pool.terminate()
    except Exception:
        pass


async def get_db_pool() -> asyncpg.Pool:
    """
    Return an active asyncpg.Pool bound to the current running event loop and DSN.
    Supports both FastAPI lifespan startup and standalone pytest calls.
    """
    global _pool, _pool_loop, _pool_dsn

    loop = asyncio.get_running_loop()
    target_dsn = settings.postgres_dsn

    if (
        _pool is not None
        and not getattr(_pool, "_closed", False)
        and _pool_loop is loop
        and _pool_dsn == target_dsn
    ):
        return _pool

    lock = _get_loop_lock(loop)
    async with lock:
        if (
            _pool is not None
            and not getattr(_pool, "_closed", False)
            and _pool_loop is loop
            and _pool_dsn == target_dsn
        ):
            return _pool

        if _pool is not None:
            old_pool = _pool
            old_loop = _pool_loop
            _pool = None
            _pool_loop = None
            _pool_dsn = None
            if old_loop is loop and not loop.is_closed():
                try:
                    await asyncio.wait_for(old_pool.close(), timeout=3.0)
                except Exception:
                    _discard_stale_pool_Sync(old_pool)
            else:
                _discard_stale_pool_Sync(old_pool)

        new_pool = await asyncpg.create_pool(
            dsn=target_dsn,
            min_size=max(1, settings.db_pool_min_size),
            max_size=max(2, settings.db_pool_max_size),
            timeout=5.0,
            command_timeout=45.0,
            init=_init_connection,
        )
        _pool = new_pool
        _pool_loop = loop
        _pool_dsn = target_dsn
        return new_pool


async def init_db_pool(*, strict: bool = False) -> asyncpg.Pool | None:
    """Initialize the shared asyncpg.Pool during FastAPI startup."""
    try:
        pool = await get_db_pool()
        logger.info(
            "ai_service_db_pool_ready",
            host=settings.postgres_host,
            port=settings.postgres_port,
            db=settings.postgres_db,
        )
        return pool
    except Exception as exc:
        if strict:
            raise
        logger.warning(
            "ai_service_db_pool_deferred",
            host=settings.postgres_host,
            port=settings.postgres_port,
            reason=str(exc),
        )
        return None


async def close_db_pool() -> None:
    """Cleanly close the shared asyncpg.Pool on FastAPI shutdown or test teardown."""
    global _pool, _pool_loop, _pool_dsn
    if _pool is None:
        return

    pool_to_close = _pool
    pool_loop = _pool_loop
    _pool = None
    _pool_loop = None
    _pool_dsn = None

    try:
        current_loop = asyncio.get_running_loop()
    except RuntimeError:
        current_loop = None

    if current_loop is not None and pool_loop is current_loop and not current_loop.is_closed():
        try:
            await asyncio.wait_for(pool_to_close.close(), timeout=5.0)
        except Exception:
            _discard_stale_pool_Sync(pool_to_close)
    else:
        _discard_stale_pool_Sync(pool_to_close)


class PooledConnectionProxy:
    """
    Wraps a pooled asyncpg.Connection so legacy `await conn.close()` callers
    release the connection cleanly back to the shared asyncpg.Pool.
    """

    def __init__(self, pool: asyncpg.Pool, conn: asyncpg.Connection) -> None:
        self._pool = pool
        self._conn = conn
        self._released = False

    @property
    def raw_connection(self) -> asyncpg.Connection:
        return self._conn

    def __getattr__(self, name: str) -> Any:
        return getattr(self._conn, name)

    async def close(self) -> None:
        if not self._released:
            self._released = True
            try:
                await self._pool.release(self._conn)
            except Exception:
                pass


async def acquire_db_connection() -> PooledConnectionProxy:
    """Acquire a pgvector-ready connection from the shared asyncpg.Pool."""
    pool = await get_db_pool()
    conn = await pool.acquire()
    return PooledConnectionProxy(pool, conn)
