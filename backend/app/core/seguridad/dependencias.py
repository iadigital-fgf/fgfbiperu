"""Dependencias de FastAPI para proteger endpoints.

Uso en cualquier endpoint (portal o sistemas):

    @router.get("/algo")
    def algo(usuario: UsuarioActual): ...

Si no hay sesión válida, FastAPI responde 401 antes de ejecutar el endpoint.
"""

from typing import Annotated

from fastapi import Depends, HTTPException, Request, status

from app.core.config import get_settings
from app.core.seguridad.modelos import Usuario
from app.core.seguridad.sesion import SesionInvalida, leer_token, nombre_cookie


def usuario_actual(request: Request) -> Usuario:
    settings = get_settings()
    token = request.cookies.get(nombre_cookie(settings))
    if not token:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Iniciá sesión para continuar.")
    try:
        return leer_token(token, settings)
    except SesionInvalida:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED, "La sesión venció. Volvé a iniciar sesión."
        ) from None


UsuarioActual = Annotated[Usuario, Depends(usuario_actual)]
