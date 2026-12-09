"""Sesión propia de la app en una cookie firmada.

Después de verificar el token de Google, el backend emite su propia sesión:
un JWT firmado con `SESION_CLAVE`, guardado en una cookie que JavaScript no puede
leer (HttpOnly). El token de Google no se guarda en ningún lado.

La sesión no se guarda en el servidor: la firma garantiza que nadie la alteró y
`exp` la hace vencer sola. Cerrar sesión borra la cookie.
"""

from datetime import UTC, datetime, timedelta

import jwt
from fastapi import Response

from app.core.config import Settings
from app.core.seguridad.modelos import Usuario

_ALGORITMO = "HS256"
_EMISOR = "reporteria-tcp"


class SesionInvalida(Exception):
    """Cookie ausente, alterada, vencida o emitida por otro sistema."""


def nombre_cookie(settings: Settings) -> str:
    # El prefijo __Host- obliga al navegador a exigir Secure, Path=/ y sin Domain:
    # la cookie no puede ser fijada ni leída por otros subdominios.
    return "__Host-sesion" if settings.cookie_segura else "sesion"


def crear_token(usuario: Usuario, settings: Settings, *, ahora: datetime | None = None) -> str:
    ahora = ahora or datetime.now(UTC)
    datos = {
        "sub": usuario.email,
        "nombre": usuario.nombre,
        "foto": usuario.foto,
        "iss": _EMISOR,
        "iat": ahora,
        "exp": ahora + timedelta(hours=settings.sesion_horas),
    }
    return jwt.encode(datos, settings.sesion_clave.get_secret_value(), algorithm=_ALGORITMO)


def leer_token(token: str, settings: Settings) -> Usuario:
    try:
        datos = jwt.decode(
            token,
            settings.sesion_clave.get_secret_value(),
            algorithms=[_ALGORITMO],  # fijo: nunca se acepta el algoritmo que diga el token
            issuer=_EMISOR,
            options={"require": ["sub", "iat", "exp", "iss"]},
        )
    except jwt.PyJWTError as e:
        raise SesionInvalida() from e
    return Usuario(email=datos["sub"], nombre=datos.get("nombre", ""), foto=datos.get("foto"))


def guardar_en_cookie(response: Response, usuario: Usuario, settings: Settings) -> None:
    response.set_cookie(
        key=nombre_cookie(settings),
        value=crear_token(usuario, settings),
        max_age=settings.sesion_horas * 3600,
        path="/",
        httponly=True,  # JavaScript no puede leerla: un script malicioso no la roba
        secure=settings.cookie_segura,  # solo viaja por HTTPS
        samesite="lax",  # no viaja en POST desde otros sitios (protege contra CSRF)
    )


def borrar_cookie(response: Response, settings: Settings) -> None:
    response.delete_cookie(
        key=nombre_cookie(settings),
        path="/",
        httponly=True,
        secure=settings.cookie_segura,
        samesite="lax",
    )
