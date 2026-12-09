"""Endpoints del portal: estado de la API y menú de sistemas.

El portal no importa ningún sistema: lee los registrados en `app.state.sistemas`,
que carga `main.py`. Así portal y sistemas quedan desacoplados.
"""

from fastapi import APIRouter, Request

from app.core.config import get_settings
from app.core.seguridad import UsuarioActual
from app.core.sistema import Sistema
from app.portal.schemas import MenuSeccion, MenuSistema, Salud

router = APIRouter(tags=["portal"])


@router.get("/health", response_model=Salud)
def health() -> Salud:
    """Chequeo de vida para Docker y Azure. No consulta datos."""
    return Salud(status="ok", version=get_settings().version)


@router.get("/menu", response_model=list[MenuSistema])
def menu(request: Request, usuario: UsuarioActual) -> list[MenuSistema]:
    """Sistemas y secciones que se muestran en el menú del portal.

    Requiere sesión. Por ahora devuelve todos los sistemas; en el paso de
    permisos devolverá solo los que el usuario puede ver (la validación real se
    hace igual en cada endpoint de datos).
    """
    sistemas: tuple[Sistema, ...] = request.app.state.sistemas
    return [
        MenuSistema(
            id=s.id,
            nombre=s.nombre,
            descripcion=s.descripcion,
            secciones=[
                MenuSeccion(id=sec.id, nombre=sec.nombre, descripcion=sec.descripcion)
                for sec in s.secciones
            ],
        )
        for s in sistemas
    ]
