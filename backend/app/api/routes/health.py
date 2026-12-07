from fastapi import APIRouter

from app.core.config import get_settings
from app.schemas.health import Health

router = APIRouter(tags=["health"])


@router.get("/health", response_model=Health)
def health() -> Health:
    return Health(status="ok", version=get_settings().version)
