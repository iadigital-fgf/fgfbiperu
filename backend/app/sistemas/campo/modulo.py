"""Declaración del sistema Campo.

Todavía no tiene secciones: se suman a medida que estén las tablas de oro de
Agritracer en Fabric. Para agregar una sección:
  1. declararla en `secciones`,
  2. crear su router en `campo/<seccion>/api.py` e incluirlo en `router`.
"""

from fastapi import APIRouter

from app.core.sistema import Sistema
from app.sistemas.campo import estado
from app.sistemas.campo.config import get_campo_settings

# Valida los nombres de tablas y columnas al arrancar (ver config.py).
get_campo_settings()

router = APIRouter()
router.include_router(estado.router)

SISTEMA = Sistema(
    id="campo",
    nombre="Campo",
    descripcion="Reportes de cosecha (Agritracer).",
    secciones=(),
    router=router,
)
