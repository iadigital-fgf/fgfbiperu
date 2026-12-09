"""Configuración común de los tests.

Las variables se fijan ANTES de importar la app, para que los tests no dependan
del backend/.env de quien los corre.
"""

import os

os.environ.update(
    {
        "ENVIRONMENT": "test",
        "GOOGLE_CLIENT_ID": "client-id-de-prueba.apps.googleusercontent.com",
        "DOMINIO_PERMITIDO": "fgftrapani.com",
        "SESION_CLAVE": "clave-de-prueba-solo-para-tests-0123456789abcdef",
        "SESION_HORAS": "8",
        # TestClient usa http://testserver: una cookie Secure no viajaría.
        "COOKIE_SEGURA": "false",
    }
)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.config import get_settings  # noqa: E402
from app.core.seguridad.modelos import Usuario  # noqa: E402
from app.core.seguridad.sesion import crear_token, nombre_cookie  # noqa: E402

get_settings.cache_clear()

USUARIO_PRUEBA = Usuario(email="ana.perez@fgftrapani.com", nombre="Ana Pérez", foto=None)


def iniciar_sesion(client: TestClient, usuario: Usuario = USUARIO_PRUEBA) -> None:
    """Deja al cliente con una sesión válida, sin pasar por Google."""
    settings = get_settings()
    client.cookies.set(nombre_cookie(settings), crear_token(usuario, settings))


@pytest.fixture
def client() -> TestClient:
    from app.main import app

    return TestClient(app)


@pytest.fixture
def client_con_sesion(client: TestClient) -> TestClient:
    iniciar_sesion(client)
    return client
