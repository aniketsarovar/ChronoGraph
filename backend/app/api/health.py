"""Health and service readiness endpoints."""

from fastapi import APIRouter

from app.core.config import get_settings
from app.core.database import check_db_status

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check():
    settings = get_settings()
    sqlite_ok, table_counts = check_db_status()

    return {
        "status": "ok" if sqlite_ok else "degraded",
        "app": settings.app_name,
        "environment": settings.app_env,
        "demo_mode": settings.is_demo_mode,
        "services": {
            "sqlite": {
                "status": "connected" if sqlite_ok else "error",
                "tables": table_counts,
            },
            "neo4j": {
                "status": "not_configured",
                "scheduled_day": 11,
            },
            "chromadb": {
                "status": "not_configured",
                "scheduled_day": 14,
            },
            "llm": {
                "provider": settings.llm_provider,
                "status": "demo_mode" if settings.is_demo_mode else "configured",
                "scheduled_day": 16,
            },
        },
    }
