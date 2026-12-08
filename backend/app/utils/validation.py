"""Small validation helpers used by inference services."""

from __future__ import annotations

from typing import Any, Iterable

from fastapi import HTTPException


def require_option(value: Any, allowed: Iterable[Any], field: str) -> Any:
    allowed_list = list(allowed)
    if value not in allowed_list:
        preview = ", ".join(str(item) for item in allowed_list[:12])
        suffix = "..." if len(allowed_list) > 12 else ""
        raise HTTPException(
            status_code=422,
            detail=f"{field} must be one of: {preview}{suffix}",
        )
    return value


def require_range(value: float, low: float, high: float, field: str) -> float:
    if value < low or value > high:
        raise HTTPException(
            status_code=422,
            detail=f"{field} must be between {low} and {high}",
        )
    return value
