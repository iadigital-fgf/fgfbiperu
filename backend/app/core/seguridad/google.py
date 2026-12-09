"""Verificación del ID token que entrega el botón de Google.

Toda la validación se hace acá, en el backend: lo que diga el frontend no cuenta.
"""

from google.auth import exceptions as google_exceptions
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from app.core.seguridad.modelos import Usuario


class TokenInvalido(Exception):
    """El token no es válido (firma, vencimiento, destinatario o emisor)."""


class DominioNoPermitido(Exception):
    """El token es válido, pero la cuenta no pertenece al dominio de la empresa."""


def verificar_id_token(token: str, *, client_id: str, dominio: str) -> Usuario:
    """Verifica el token y devuelve el usuario si es una cuenta válida del dominio.

    La librería oficial de Google controla firma, vencimiento, emisor y que el
    token sea para nuestra app (`aud`). Acá se suma el control de cuenta.
    """
    if not client_id:
        # Sin audience, la librería NO verifica el destinatario del token:
        # aceptaría tokens emitidos para cualquier otra app. Nunca lo permitimos.
        raise TokenInvalido("Login no configurado: falta GOOGLE_CLIENT_ID.")

    try:
        datos = id_token.verify_oauth2_token(
            token, google_requests.Request(), audience=client_id, clock_skew_in_seconds=10
        )
    except (ValueError, google_exceptions.GoogleAuthError) as e:
        raise TokenInvalido("Token de Google inválido.") from e

    if datos.get("email_verified") is not True:
        raise TokenInvalido("El email de la cuenta no está verificado.")

    # `hd` solo existe en cuentas de Google Workspace: una cuenta @gmail.com no lo trae.
    email = str(datos.get("email", "")).lower()
    if datos.get("hd") != dominio or not email.endswith(f"@{dominio}"):
        raise DominioNoPermitido(f"Solo se permiten cuentas de {dominio}.")

    return Usuario(email=email, nombre=datos.get("name") or email, foto=datos.get("picture"))
