"""Declaración del sistema Campo.

Para agregar una sección:
  1. crear su router en `campo/<seccion>/api.py` e incluirlo en `router`,
  2. declararla en `secciones` cuando tenga pantalla (eso la muestra en el menú).

La sección "cosecha" ya tiene sus endpoints; se declara cuando esté su pantalla.
"""

from fastapi import APIRouter

from app.core.sistema import Sistema
from app.sistemas.campo import estado
from app.sistemas.campo.config import get_campo_settings
from app.sistemas.campo.cosecha import api as cosecha

# Valida los nombres de tablas y columnas al arrancar (ver config.py).
get_campo_settings()

router = APIRouter()
router.include_router(estado.router)
router.include_router(cosecha.router)

SISTEMA = Sistema(
    id="campo",
    nombre="Campo",
    descripcion="Reportes de cosecha (Agritracer).",
    secciones=(),
    router=router,
)
