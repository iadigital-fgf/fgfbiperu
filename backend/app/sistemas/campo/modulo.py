"""Declaración del sistema Campo.

Todavía no tiene secciones: se suman a medida que estén las tablas de oro de
Agritracer en Fabric. Para agregar una sección:
  1. declararla en `secciones`,
  2. crear su router en `campo/<seccion>/api.py` e incluirlo en `router`.
"""

from fastapi import APIRouter

from app.core.sistema import Sistema

router = APIRouter()

SISTEMA = Sistema(
    id="campo",
    nombre="Campo",
    descripcion="Reportes de cosecha (Agritracer).",
    secciones=(),
    router=router,
)
