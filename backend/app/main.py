"""ChronoGraph FastAPI application entry point."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.anomalies import router as anomalies_router
from app.api.auth import router as auth_router
from app.api.copilot import router as copilot_router
from app.api.events import router as events_router
from app.api.health import router as health_router
from app.api.reconstruction import router as reconstruction_router
from app.core.config import get_settings
from app.core.database import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


def create_app() -> FastAPI:
    settings = get_settings()

    application = FastAPI(
        title=f"{settings.app_name} API",
        description=(
            "Temporal GraphRAG backend for enterprise forensic investigation. "
            "All demonstration datasets are synthetic."
        ),
        version="0.2.0",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.get("/", tags=["Root"])
    def root():
        return {
            "name": settings.app_name,
            "version": "0.2.0",
            "docs": "/docs",
            "health": "/api/health",
            "demo_mode": settings.is_demo_mode,
        }

    application.include_router(health_router, prefix="/api")
    application.include_router(auth_router, prefix="/api")
    application.include_router(events_router, prefix="/api")
    application.include_router(reconstruction_router, prefix="/api")
    application.include_router(copilot_router, prefix="/api")
    application.include_router(anomalies_router, prefix="/api")
    return application


app = create_app()
