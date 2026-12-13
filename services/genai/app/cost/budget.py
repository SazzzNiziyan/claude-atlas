"""Hard daily AI spend cap (DAILY_AI_BUDGET_USD).

Before this module existed the budget was configured but never enforced, so a
burst of assistant traffic could spend without limit. The check runs before any
paid model call. It fails closed: if today's spend cannot be read, the paid call
is refused rather than allowed blind.
"""
from __future__ import annotations

import logging
from collections.abc import Callable

from app.config import get_settings
from app.security.guardrails import GuardrailViolation

logger = logging.getLogger("claude_atlas.genai.budget")


def get_spend_today_usd() -> float:
    """Sum of estimated cost recorded in ai_usage for the current UTC day."""
    from app.db import get_db_connection  # local import keeps unit tests DB-free

    with get_db_connection() as conn, conn.cursor() as cur:
        cur.execute(
            """
            SELECT COALESCE(SUM(estimated_cost_usd), 0)::float AS spent
            FROM ai_usage
            WHERE created_at >= date_trunc('day', now() AT TIME ZONE 'utc') AT TIME ZONE 'utc'
            """
        )
        row = cur.fetchone()
        return float(row["spent"] if row else 0.0)


def enforce_daily_budget(
    spent_fn: Callable[[], float] = get_spend_today_usd,
    budget_usd: float | None = None,
) -> float:
    """Raise GuardrailViolation when today's spend has reached the budget.

    Returns the remaining budget in USD when the call may proceed.
    """
    budget = get_settings().daily_ai_budget_usd if budget_usd is None else budget_usd
    if budget <= 0:
        raise GuardrailViolation(
            "daily_budget_exhausted", "AI requests are disabled (DAILY_AI_BUDGET_USD is 0).", status_code=429
        )
    try:
        spent = float(spent_fn())
    except Exception:
        logger.exception("Could not read today's AI spend; refusing paid model call (fail closed).")
        raise GuardrailViolation(
            "budget_check_unavailable",
            "AI usage accounting is unavailable, so paid model calls are paused.",
            status_code=503,
        ) from None
    if spent >= budget:
        logger.warning("Daily AI budget reached: spent %.4f of %.2f USD", spent, budget)
        raise GuardrailViolation(
            "daily_budget_exhausted",
            "The daily AI budget has been reached. Please try again tomorrow.",
            status_code=429,
        )
    return budget - spent
