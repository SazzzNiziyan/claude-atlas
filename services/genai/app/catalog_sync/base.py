"""Shared run context: run bookkeeping, checkpoints, limits and coverage notes."""
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from typing import Any

from app.catalog_sync.http import PoliteClient, redact
from app.catalog_sync.store import CatalogStore, RunCounts

logger = logging.getLogger("claude_atlas.catalog_sync")


@dataclass
class SyncContext:
    source_key: str
    store: CatalogStore
    client: PoliteClient
    max_items: int | None = None
    counts: RunCounts = field(default_factory=RunCounts)
    gaps: list[str] = field(default_factory=list)
    notes: dict[str, Any] = field(default_factory=dict)
    estimate: int | None = None
    partial: bool = False
    checkpoint: dict[str, Any] = field(default_factory=dict)
    run_id: str = ""
    _source_id: str | None = None

    def begin(self, reset: bool = False) -> None:
        if reset:
            self.store.clear_checkpoint(self.source_key)
        self.checkpoint = self.store.get_checkpoint(self.source_key)
        if self.checkpoint:
            self.notes["resumed_from_checkpoint"] = True
        self.run_id = self.store.start_run(self.source_key)

    def source(self, name: str, base_url: str, source_type: str, provider_kind: str, trust_tier: int) -> str:
        self._source_id = self.store.ensure_source(name, base_url, source_type, provider_kind, trust_tier)
        return self._source_id

    def save_checkpoint(self, cursor: dict[str, Any]) -> None:
        self.store.save_checkpoint(self.source_key, cursor)

    def limit_reached(self) -> bool:
        if self.max_items is not None and self.counts.discovered >= self.max_items:
            self.partial = True
            self.notes["stopped_at_max_items"] = self.max_items
            return True
        return False

    def finish(self, source_id: str, key_prefix: str | None = None) -> None:
        status = "partial" if self.partial or self.gaps else "completed"
        if status == "completed":
            self.store.clear_checkpoint(self.source_key)
            if key_prefix:
                self.notes["marked_missing_from_source"] = self.store.mark_stale(key_prefix, source_id)
        self.notes["coverage_gaps"] = self.gaps
        self.store.finish_run(self.run_id, status, self.counts, self.notes)
        self.store.update_source_stats(source_id, self.counts, status, self.estimate, self.gaps)
        logger.info("%s finished: %s %s", self.source_key, status, vars(self.counts))

    def fail(self, error: BaseException) -> None:
        msg = redact(f"{type(error).__name__}: {error}")[:1000]
        self.notes["coverage_gaps"] = self.gaps
        self.store.finish_run(self.run_id, "failed", self.counts, self.notes, msg)
        if self._source_id:
            self.store.update_source_stats(self._source_id, self.counts, "failed", self.estimate, self.gaps)
