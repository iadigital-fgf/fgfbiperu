"""Acceso a Fabric (core/datos) y estado de datos de Campo.

Ninguno de estos tests se conecta a Fabric: usan una conexión falsa que registra el
SQL y los parámetros que recibió.
"""

from datetime import date

import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.core.datos import (
    ErrorDatos,
    Fabric,
    FabricNoConfigurado,
    FuenteDatos,
    IdentificadorInvalido,
    Lectura,
    get_fuente_datos,
    validar_columna,
    validar_tabla,
)
from app.core.datos.identificadores import citar
from app.sistemas.campo.config import CampoSettings

SERVIDOR = "abc123-xyz.datawarehouse.fabric.microsoft.com"


class CursorFalso:
    def __init__(self, columnas, filas, error=None):
        self.description = [(c,) for c in columnas]
        self._filas = filas
        self._error = error
        self.ejecutado = None

    def execute(self, sql, parametros):
        if self._error:
            raise self._error
        self.ejecutado = (sql, parametros)

    def fetchall(self):
        return self._filas


class ConexionFalsa:
    def __init__(self, cursor):
        self._cursor = cursor
        self.timeout = 0
        self.cerrada = False

    def cursor(self):
        return self._cursor

    def close(self):
        self.cerrada = True


def armar(columnas=("n",), filas=((1,),), error=None, **config):
    """Devuelve (fabric, registro) con una conexión falsa."""
    valores = {"fabric_servidor": SERVIDOR, "fabric_base": "LH_Prueba", "environment": "test"}
    valores.update(config)
    settings = Settings(**valores)
    cursor = CursorFalso(list(columnas), [tuple(f) for f in filas], error)
    conexion = ConexionFalsa(cursor)
    registro = {"cursor": cursor, "conexion": conexion}

    def conectar(cadena, token_provider, timeout):
        registro["cadena"], registro["timeout_conexion"] = cadena, timeout
        return conexion

    return Fabric(settings, conectar=conectar), registro


# --- Nombres de tablas y columnas ---


@pytest.mark.parametrize("nombre", ["FECHA", "TOTAL_KILOS", "_fecha_proceso", "col1"])
def test_columnas_validas(nombre):
    assert validar_columna(nombre) == nombre


@pytest.mark.parametrize(
    "nombre",
    ["", "1col", "MÓDULO", "col; DROP TABLE x", "[FECHA]", "a b", "FECHA--", "a.b"],
)
def test_columnas_invalidas(nombre):
    with pytest.raises(IdentificadorInvalido):
        validar_columna(nombre)


@pytest.mark.parametrize("nombre", ["esq.tabla", "LH_Uno.esq.tabla"])
def test_tablas_validas(nombre):
    assert validar_tabla(nombre) == nombre


@pytest.mark.parametrize("nombre", ["tabla", "a.b.c.d", "esq.tabla; DROP x", "esq.[tabla]", "esq."])
def test_tablas_invalidas(nombre):
    with pytest.raises(IdentificadorInvalido):
        validar_tabla(nombre)


def test_citar_pone_corchetes_por_parte():
    assert citar("esq.tabla") == "[esq].[tabla]"
    assert citar("FECHA") == "[FECHA]"
    with pytest.raises(IdentificadorInvalido):
        citar("x]; DROP TABLE y; --")


# --- Consultas ---


def test_los_valores_viajan_como_parametros_y_no_en_el_sql():
    fabric, reg = armar()
    valor_malicioso = "M3' OR '1'='1"
    fabric.consultar(
        "SELECT {kilos} FROM {tabla} WHERE {modulo} = ? AND {fecha} BETWEEN ? AND ?",
        (valor_malicioso, date(2026, 3, 1), date(2026, 3, 31)),
        nombres={"kilos": "K", "tabla": "esq.t", "modulo": "M", "fecha": "F"},
    )
    sql, parametros = reg["cursor"].ejecutado
    assert sql == "SELECT [K] FROM [esq].[t] WHERE [M] = ? AND [F] BETWEEN ? AND ?"
    assert valor_malicioso not in sql
    assert parametros == (valor_malicioso, date(2026, 3, 1), date(2026, 3, 31))


def test_devuelve_filas_como_diccionarios_y_cierra_la_conexion():
    fabric, reg = armar(columnas=("modulo", "kilos"), filas=[("M02", 10), ("M04", 20)])
    filas = fabric.consultar("SELECT 1")
    assert filas == [{"modulo": "M02", "kilos": 10}, {"modulo": "M04", "kilos": 20}]
    assert reg["conexion"].cerrada


def test_aplica_los_timeouts_y_arma_la_cadena_de_conexion():
    fabric, reg = armar(fabric_timeout_conexion=15, fabric_timeout_consulta=45)
    fabric.consultar("SELECT 1")
    assert reg["timeout_conexion"] == 15
    assert reg["conexion"].timeout == 45
    assert reg["cadena"] == (
        f"Server={SERVIDOR},1433;Database=LH_Prueba;Encrypt=yes;TrustServerCertificate=no;"
    )


@pytest.mark.parametrize(
    "sql",
    ["DELETE FROM t", "UPDATE t SET a = 1", "SELECT 1; DROP TABLE t", "  drop table t", "EXEC x"],
)
def test_solo_permite_consultas_de_lectura(sql):
    fabric, reg = armar()
    with pytest.raises(ValueError):
        fabric.consultar(sql)
    assert "cadena" not in reg  # ni siquiera se conectó


def test_acepta_with_y_minusculas():
    fabric, _ = armar()
    fabric.consultar("with x as (select 1 as n) select n from x")


def test_sin_configuracion_avisa_sin_conectarse():
    fabric, reg = armar(fabric_servidor="")
    with pytest.raises(FabricNoConfigurado):
        fabric.consultar("SELECT 1")
    assert "cadena" not in reg


@pytest.mark.parametrize(
    "config",
    [{"fabric_servidor": "srv;Authentication=x"}, {"fabric_base": "LH;Encrypt=no"}],
)
def test_rechaza_opciones_inyectadas_en_la_cadena_de_conexion(config):
    fabric, reg = armar(**config)
    with pytest.raises(FabricNoConfigurado):
        fabric.consultar("SELECT 1")
    assert "cadena" not in reg


def test_un_error_del_driver_se_convierte_en_error_de_datos(caplog):
    fabric, reg = armar(error=RuntimeError("login failed for user"))
    with pytest.raises(ErrorDatos) as info:
        fabric.consultar("SELECT ? AS x", ("valor-del-usuario",))
    assert "login failed" not in str(info.value)  # el detalle técnico no llega al usuario
    assert "login failed" in caplog.text  # pero queda en el log del servidor
    assert "valor-del-usuario" not in caplog.text  # sin los parámetros consultados
    assert reg["conexion"].cerrada


# --- Configuración ---


def test_produccion_exige_identidad_administrada():
    base = {
        "environment": "production",
        "sesion_clave": "x" * 40,
        "google_client_id": "id",
        "cookie_segura": True,
    }
    with pytest.raises(ValidationError, match="FABRIC_CREDENCIAL"):
        Settings(**base, fabric_credencial="navegador")
    Settings(**base, fabric_credencial="administrada")


def test_campo_valida_los_nombres_de_la_configuracion(monkeypatch):
    monkeypatch.setenv("CAMPO_COL_KILOS", "KILOS; DROP TABLE x")
    with pytest.raises(ValidationError):
        CampoSettings()


def test_campo_toma_los_nombres_de_variables_de_entorno(monkeypatch):
    monkeypatch.setenv("CAMPO_TABLA_PRODUCCION", "oro.cosecha_diaria")
    assert CampoSettings().tabla_produccion == "oro.cosecha_diaria"


# --- Endpoint de estado de Campo ---


class FabricFalso:
    def __init__(self, filas=None, error=None):
        self.filas, self.error, self.llamadas = filas, error, []

    def consultar(self, plantilla, parametros=(), nombres=None):
        self.llamadas.append((plantilla, parametros, nombres))
        if self.error:
            raise self.error
        return self.filas

    def leer(self, plantilla, parametros=(), nombres=None):
        return Lectura(filas=self.consultar(plantilla, parametros, nombres), leido_en=None)


def test_fabric_y_el_falso_cumplen_la_interfaz():
    fabric, _ = armar()
    assert isinstance(fabric, FuenteDatos)
    assert isinstance(FabricFalso(), FuenteDatos)


@pytest.fixture
def con_fabric(client_con_sesion):
    """Devuelve una función que instala un Fabric falso en la app."""
    app = client_con_sesion.app

    def instalar(falso):
        app.dependency_overrides[get_fuente_datos] = lambda: falso
        return client_con_sesion

    yield instalar
    app.dependency_overrides.clear()


def test_estado_datos_requiere_sesion(client):
    assert client.get("/api/campo/estado-datos").status_code == 401


def test_estado_datos_devuelve_filas_y_rango(con_fabric):
    falso = FabricFalso(
        filas=[{"filas": 6, "fecha_min": date(2026, 11, 20), "fecha_max": date(2026, 11, 20)}]
    )
    res = con_fabric(falso).get("/api/campo/estado-datos")
    assert res.status_code == 200
    assert res.json() == {
        "tabla": "esquemas_jabasDiarias.gold_agritracer_produccion",
        "filas": 6,
        "fecha_min": "2026-11-20",
        "fecha_max": "2026-11-20",
    }
    _, parametros, nombres = falso.llamadas[0]
    assert parametros == ()
    assert nombres == {
        "tabla": "esquemas_jabasDiarias.gold_agritracer_produccion",
        "fecha": "FECHA",
    }


def test_estado_datos_tabla_vacia(con_fabric):
    falso = FabricFalso(filas=[{"filas": 0, "fecha_min": None, "fecha_max": None}])
    res = con_fabric(falso).get("/api/campo/estado-datos")
    assert res.status_code == 200
    assert res.json()["fecha_max"] is None


def test_estado_datos_si_fabric_falla_responde_503(con_fabric):
    falso = FabricFalso(error=ErrorDatos("No se pudieron leer los datos de Fabric."))
    res = con_fabric(falso).get("/api/campo/estado-datos")
    assert res.status_code == 503
    assert res.json() == {"detail": "No se pudieron leer los datos de Fabric."}
