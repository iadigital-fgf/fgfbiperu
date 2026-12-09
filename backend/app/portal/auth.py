"""Endpoints de login, logout y usuario actual."""

import logging

from fastapi import APIRouter, HTTPException, Response, status
from pydantic import BaseModel, Field

from app.core.config import get_settings
from app.core.seguridad import Usuario, UsuarioActual
from app.core.seguridad.google import DominioNoPermitido, TokenInvalido, verificar_id_token
from app.core.seguridad.sesion import borrar_cookie, guardar_en_cookie

logger = logging.getLogger(__name__)

router = APIRouter(tags=["sesión"])


class PedidoLogin(BaseModel):
    # ID token (JWT) que entrega el botón de Google Identity Services.
    credential: str = Field(min_length=1, max_length=8192)


@router.post("/auth/login", response_model=Usuario)
def login(pedido: PedidoLogin, response: Response) -> Usuario:
    settings = get_settings()
    if not settings.login_configurado:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "El login no está configurado.")

    try:
        usuario = verificar_id_token(
            pedido.credential,
            client_id=settings.google_client_id,
            dominio=settings.dominio_permitido,
        )
    except DominioNoPermitido as e:
        logger.info("Login rechazado: cuenta fuera del dominio permitido")
        raise HTTPException(status.HTTP_403_FORBIDDEN, str(e)) from None
    except TokenInvalido:
        logger.info("Login rechazado: token inválido")
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "No se pudo iniciar sesión.") from None

    guardar_en_cookie(response, usuario, settings)
    logger.info("Login correcto: %s", usuario.email)
    return usuario


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    borrar_cookie(response, get_settings())


@router.get("/me", response_model=Usuario)
def me(usuario: UsuarioActual) -> Usuario:
    """Usuario de la sesión actual. Con 401, el frontend muestra la pantalla de login."""
    return usuario
