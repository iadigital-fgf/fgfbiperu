"""Login con Google, sesión y protección de endpoints.

La verificación criptográfica del token la hace la librería oficial de Google;
acá se simula su respuesta para probar NUESTRAS reglas: dominio, email
verificado, destinatario, manejo de errores y sesión.
"""

from datetime import UTC, datetime, timedelta

import jwt
import pytest
from google.auth import exceptions as google_exceptions

from app.core.config import Settings, get_settings
from app.core.seguridad import google as modulo_google
from app.core.seguridad.google import DominioNoPermitido, TokenInvalido, verificar_id_token
from app.core.seguridad.sesion import crear_token, nombre_cookie
from tests.conftest import USUARIO_PRUEBA

TOKEN_VALIDO = {
    "iss": "https://accounts.google.com",
    "email": "Ana.Perez@fgftrapani.com",
    "email_verified": True,
    "hd": "fgftrapani.com",
    "name": "Ana Pérez",
    "picture": "https://lh3.googleusercontent.com/foto",
}


@pytest.fixture
def google(monkeypatch):
    """Simula a Google: `google.responder(datos)` o `google.fallar(excepcion)`."""

    class Simulador:
        llamadas: list[dict] = []
        resultado: dict | Exception = TOKEN_VALIDO

        def responder(self, datos: dict) -> None:
            self.resultado = datos

        def fallar(self, error: Exception) -> None:
            self.resultado = error

    sim = Simulador()
    sim.llamadas = []

    def verificar(token, request, audience=None, clock_skew_in_seconds=0):
        sim.llamadas.append({"token": token, "audience": audience})
        if isinstance(sim.resultado, Exception):
            raise sim.resultado
        return sim.resultado

    monkeypatch.setattr(modulo_google.id_token, "verify_oauth2_token", verificar)
    return sim


def login(client, credential="token-de-google"):
    return client.post("/api/auth/login", json={"credential": credential})


# --- Login ------------------------------------------------------------------------


def test_login_correcto_crea_sesion(client, google):
    res = login(client)
    assert res.status_code == 200
    assert res.json() == {
        "email": "ana.perez@fgftrapani.com",
        "nombre": "Ana Pérez",
        "foto": "https://lh3.googleusercontent.com/foto",
    }
    # Con la cookie recibida, el usuario ya puede usar la app.
    assert client.get("/api/me").json()["email"] == "ana.perez@fgftrapani.com"
    assert client.get("/api/menu").status_code == 200


def test_login_verifica_que_el_token_sea_para_nuestra_app(client, google):
    login(client)
    assert google.llamadas[0]["audience"] == get_settings().google_client_id


def test_cookie_de_sesion_es_httponly_y_samesite(client, google):
    cabecera = login(client).headers["set-cookie"].lower()
    assert "httponly" in cabecera
    assert "samesite=lax" in cabecera
    assert "path=/" in cabecera


@pytest.mark.parametrize(
    "cambios",
    [
        {"hd": "otraempresa.com", "email": "juan@otraempresa.com"},  # otro Workspace
        {"hd": None, "email": "juan@gmail.com"},  # cuenta personal: sin hd
        {"email": "juan@otraempresa.com"},  # hd correcto pero email de otro dominio
        {"hd": "fgftrapani.com.ar"},  # dominio parecido
    ],
)
def test_login_rechaza_cuentas_de_otro_dominio(client, google, cambios):
    google.responder({**TOKEN_VALIDO, **cambios})
    res = login(client)
    assert res.status_code == 403
    assert "fgftrapani.com" in res.json()["detail"]
    assert "set-cookie" not in res.headers


@pytest.mark.parametrize("verificado", [False, None, "true"])
def test_login_rechaza_email_no_verificado(client, google, verificado):
    google.responder({**TOKEN_VALIDO, "email_verified": verificado})
    res = login(client)
    assert res.status_code == 401
    assert "set-cookie" not in res.headers


@pytest.mark.parametrize(
    "error",
    [
        ValueError("Token expired / wrong audience / bad signature"),
        google_exceptions.GoogleAuthError("Wrong issuer"),
    ],
)
def test_login_rechaza_tokens_invalidos(client, google, error):
    google.fallar(error)
    res = login(client)
    assert res.status_code == 401
    assert res.json()["detail"] == "No se pudo iniciar sesión."  # sin detalles internos
    assert "set-cookie" not in res.headers


def test_login_sin_credencial_es_rechazado(client, google):
    assert client.post("/api/auth/login", json={"credential": ""}).status_code == 422
    assert client.post("/api/auth/login", json={}).status_code == 422


def test_sin_client_id_no_se_acepta_ningun_token(google):
    # Sin audience, la librería de Google no verificaría el destinatario del token.
    with pytest.raises(TokenInvalido):
        verificar_id_token("x", client_id="", dominio="fgftrapani.com")
    assert google.llamadas == []


def test_login_sin_configurar_responde_503(client, google, monkeypatch):
    monkeypatch.setattr(get_settings(), "google_client_id", "")
    assert login(client).status_code == 503
    assert google.llamadas == []


def test_verificar_id_token_devuelve_email_en_minusculas(google):
    usuario = verificar_id_token("x", client_id="id", dominio="fgftrapani.com")
    assert usuario.email == "ana.perez@fgftrapani.com"


def test_dominio_no_permitido_es_un_error_distinto(google):
    google.responder({**TOKEN_VALIDO, "hd": "otra.com", "email": "a@otra.com"})
    with pytest.raises(DominioNoPermitido):
        verificar_id_token("x", client_id="id", dominio="fgftrapani.com")


# --- Sesión -----------------------------------------------------------------------


def test_me_sin_sesion_es_401(client):
    assert client.get("/api/me").status_code == 401


def _con_cookie(client, valor):
    client.cookies.set(nombre_cookie(get_settings()), valor)
    return client


def test_sesion_alterada_es_rechazada(client):
    token = crear_token(USUARIO_PRUEBA, get_settings())
    cabecera, datos, firma = token.split(".")
    alterado = f"{cabecera}.{datos[:-2]}xx.{firma}"
    assert _con_cookie(client, alterado).get("/api/me").status_code == 401


def test_sesion_vencida_es_rechazada(client):
    hace_un_dia = datetime.now(UTC) - timedelta(days=1)
    token = crear_token(USUARIO_PRUEBA, get_settings(), ahora=hace_un_dia)
    assert _con_cookie(client, token).get("/api/me").status_code == 401


def test_sesion_firmada_con_otra_clave_es_rechazada(client):
    ahora = datetime.now(UTC)
    token = jwt.encode(
        {"sub": "intruso@fgftrapani.com", "iss": "reporteria-tcp", "iat": ahora,
         "exp": ahora + timedelta(hours=1)},
        "otra-clave-cualquiera-de-32-caracteres!!",
        algorithm="HS256",
    )
    assert _con_cookie(client, token).get("/api/me").status_code == 401


def test_sesion_sin_firma_es_rechazada(client):
    ahora = datetime.now(UTC)
    token = jwt.encode(
        {"sub": "intruso@fgftrapani.com", "iss": "reporteria-tcp", "iat": ahora,
         "exp": ahora + timedelta(hours=1)},
        None,
        algorithm="none",
    )
    assert _con_cookie(client, token).get("/api/me").status_code == 401


def test_sesion_de_otro_emisor_es_rechazada(client):
    ahora = datetime.now(UTC)
    clave = get_settings().sesion_clave.get_secret_value()
    token = jwt.encode(
        {"sub": "a@fgftrapani.com", "iss": "otro-sistema", "iat": ahora,
         "exp": ahora + timedelta(hours=1)},
        clave,
        algorithm="HS256",
    )
    assert _con_cookie(client, token).get("/api/me").status_code == 401


def test_logout_cierra_la_sesion(client, google):
    login(client)
    assert client.get("/api/me").status_code == 200
    res = client.post("/api/auth/logout")
    assert res.status_code == 204
    assert client.get("/api/me").status_code == 401


# --- Configuración ----------------------------------------------------------------

_PRODUCCION_OK = {
    "environment": "production",
    "google_client_id": "id.apps.googleusercontent.com",
    "sesion_clave": "x" * 32,
    "cookie_segura": True,
    # Explícito para no depender del .env local (en desarrollo suele ser "navegador").
    "fabric_credencial": "administrada",
}


def test_produccion_con_configuracion_completa_arranca():
    Settings(**_PRODUCCION_OK)


@pytest.mark.parametrize(
    "cambio",
    [{"sesion_clave": ""}, {"sesion_clave": "corta"}, {"google_client_id": ""},
     {"cookie_segura": False}],
)
def test_produccion_no_arranca_con_configuracion_insegura(cambio):
    with pytest.raises(ValueError):
        Settings(**{**_PRODUCCION_OK, **cambio})


def test_desarrollo_sin_clave_genera_una_temporal():
    s = Settings(environment="development", sesion_clave="")
    assert len(s.sesion_clave.get_secret_value()) >= 32


def test_cookie_segura_usa_prefijo_host():
    assert nombre_cookie(Settings(cookie_segura=True)) == "__Host-sesion"
    assert nombre_cookie(Settings(cookie_segura=False)) == "sesion"
