"""Reporte de cosecha: períodos y endpoints. Sin conexión a Fabric."""

from datetime import UTC, date, datetime

import pytest

from app.core.datos import ErrorDatos, FuenteDatos, Lectura, get_fuente_datos
from app.sistemas.campo.config import CampoSettings
from app.sistemas.campo.cosecha import servicio
from app.sistemas.campo.cosecha.modelos import FiltrosKilos
from app.sistemas.campo.cosecha.periodos import TipoPeriodo, rango, validar_rango

T = TipoPeriodo
LEIDO = datetime(2026, 12, 10, 15, 30, tzinfo=UTC)


# --- Períodos ---


@pytest.mark.parametrize(
    ("tipo", "fecha", "desde", "hasta"),
    [
        (T.dia, date(2026, 11, 20), date(2026, 11, 20), date(2026, 11, 20)),
        # semana de lunes a domingo (20/11/2026 es viernes)
        (T.semana, date(2026, 11, 20), date(2026, 11, 16), date(2026, 11, 22)),
        (T.semana, date(2026, 11, 16), date(2026, 11, 16), date(2026, 11, 22)),  # lunes
        (T.semana, date(2026, 11, 22), date(2026, 11, 16), date(2026, 11, 22)),  # domingo
        (T.semana, date(2026, 12, 31), date(2026, 12, 28), date(2027, 1, 3)),  # cruza el año
        (T.mes, date(2026, 11, 20), date(2026, 11, 1), date(2026, 11, 30)),
        (T.mes, date(2028, 2, 10), date(2028, 2, 1), date(2028, 2, 29)),  # bisiesto
        (T.trimestre, date(2026, 1, 15), date(2026, 1, 1), date(2026, 3, 31)),
        (T.trimestre, date(2026, 5, 1), date(2026, 4, 1), date(2026, 6, 30)),
        (T.trimestre, date(2026, 9, 30), date(2026, 7, 1), date(2026, 9, 30)),
        (T.trimestre, date(2026, 11, 20), date(2026, 10, 1), date(2026, 12, 31)),
        (T.semestre, date(2026, 6, 30), date(2026, 1, 1), date(2026, 6, 30)),
        (T.semestre, date(2026, 7, 1), date(2026, 7, 1), date(2026, 12, 31)),
        (T.campania, date(2026, 11, 20), date(2026, 2, 1), date(2026, 12, 31)),
        (T.campania, date(2026, 2, 1), date(2026, 2, 1), date(2026, 12, 31)),
        # en enero no hay cosecha: corresponde la campaña que terminó en diciembre
        (T.campania, date(2027, 1, 10), date(2026, 2, 1), date(2026, 12, 31)),
    ],
)
def test_rango_de_cada_periodo(tipo, fecha, desde, hasta):
    assert rango(tipo, fecha) == (desde, hasta)


def test_validar_rango():
    validar_rango(date(2026, 11, 20), date(2026, 11, 20))  # un día
    validar_rango(date(2028, 1, 1), date(2028, 12, 31))  # año bisiesto completo
    with pytest.raises(ValueError, match="posterior"):
        validar_rango(date(2026, 11, 21), date(2026, 11, 20))
    with pytest.raises(ValueError, match="un año"):
        validar_rango(date(2026, 1, 1), date(2027, 1, 2))


def test_zona_horaria_por_defecto_y_validacion(monkeypatch):
    assert CampoSettings().zona_horaria == "America/Lima"
    monkeypatch.setenv("CAMPO_ZONA_HORARIA", "Marte/Olimpo")
    with pytest.raises(ValueError, match="Zona horaria"):
        CampoSettings()


def test_columna_etapa_configurable(monkeypatch):
    monkeypatch.setenv("CAMPO_COL_ETAPA", "ETAPA_CAMPO")
    assert CampoSettings().col_etapa == "ETAPA_CAMPO"
    monkeypatch.setenv("CAMPO_COL_ETAPA", "ETAPA; DROP TABLE x")
    with pytest.raises(ValueError):
        CampoSettings()


# --- Fabric falso ---

# Filas como las de oro el 20/11/2026.
FILAS_KILOS = [
    {"etapa": "Etapa 1", "modulo": "Módulo 04", "lote": 89, "kilos": 12138},
    {"etapa": "Etapa 1", "modulo": "Módulo 02", "lote": 39, "kilos": 8358},
    {"etapa": "Etapa 1", "modulo": "Módulo 02", "lote": 41, "kilos": 3696},
    {"etapa": "Etapa 1", "modulo": "Módulo 04", "lote": 86, "kilos": 672},
    {"etapa": "Etapa 1", "modulo": "Módulo 04", "lote": 88, "kilos": 7308},
    {"etapa": "Etapa 1", "modulo": "Módulo 04", "lote": 95, "kilos": 6762},
]
D = date(2026, 11, 20)
FILAS_FILTROS = [
    {**{k: f[k] for k in ("etapa", "modulo", "lote")}, "fecha_min": D, "fecha_max": D}
    for f in FILAS_KILOS
]


class FabricFalso:
    """Responde según la consulta: la de filtros (MIN/MAX) o la de kilos (SUM)."""

    def __init__(self, kilos=None, filtros=None, error=None):
        self.kilos = FILAS_KILOS if kilos is None else kilos
        self.filtros = FILAS_FILTROS if filtros is None else filtros
        self.error = error
        self.llamadas = []

    def leer(self, plantilla, parametros=(), nombres=None):
        self.llamadas.append((plantilla, tuple(parametros), nombres))
        if self.error:
            raise self.error
        filas = self.kilos if "SUM(" in plantilla else self.filtros
        return Lectura(filas=filas, leido_en=LEIDO)

    def consultar(self, plantilla, parametros=(), nombres=None):
        return self.leer(plantilla, parametros, nombres).filas

    def llamada_kilos(self):
        return next(ll for ll in self.llamadas if "SUM(" in ll[0])


def test_el_falso_cumple_la_interfaz():
    assert isinstance(FabricFalso(), FuenteDatos)


# --- Servicio (sin HTTP ni SQL) ---


def test_servicio_suma_lote_modulo_etapa_y_total():
    filas = [
        {"etapa": "Etapa 2", "modulo": "Módulo 07", "lote": 5, "kilos": 100},
        {"etapa": "Etapa 1", "modulo": "Módulo 02", "lote": 39, "kilos": 10},
        {"etapa": "Etapa 1", "modulo": "Módulo 02", "lote": 41, "kilos": 20},
        {"etapa": "Etapa 1", "modulo": "Módulo 04", "lote": 86, "kilos": None},  # SUM vacío
    ]
    rep = servicio.armar_reporte(D, D, FiltrosKilos(), Lectura(filas, LEIDO), D)
    assert rep.total_kilos == 130
    assert [(e.etapa, e.kilos) for e in rep.por_etapa] == [("Etapa 1", 30), ("Etapa 2", 100)]
    assert [(m.modulo, m.kilos) for m in rep.por_modulo] == [
        ("Módulo 02", 30),
        ("Módulo 04", 0),
        ("Módulo 07", 100),
    ]
    assert [lo.lote for lo in rep.por_lote] == [39, 41, 86, 5]


def test_servicio_ultima_fecha():
    filas = [
        {"fecha_max": date(2026, 11, 20)},
        {"fecha_max": None},
        {"fecha_max": date(2026, 3, 1)},
    ]
    assert servicio.ultima_fecha(filas) == date(2026, 11, 20)
    assert servicio.ultima_fecha([]) is None


@pytest.fixture
def con_fabric(client_con_sesion):
    app = client_con_sesion.app

    def instalar(falso):
        app.dependency_overrides[get_fuente_datos] = lambda: falso
        return client_con_sesion

    yield instalar
    app.dependency_overrides.clear()


# --- Sesión ---


@pytest.mark.parametrize(
    "url",
    [
        "/api/campo/cosecha/periodo?tipo=dia",
        "/api/campo/cosecha/filtros",
        "/api/campo/cosecha/kilos?desde=2026-11-20&hasta=2026-11-20",
    ],
)
def test_todos_requieren_sesion(client, url):
    assert client.get(url).status_code == 401


# --- /periodo ---


def test_periodo_con_fecha(client_con_sesion):
    res = client_con_sesion.get("/api/campo/cosecha/periodo?tipo=semana&fecha=2026-11-20")
    assert res.status_code == 200
    cuerpo = res.json()
    assert (cuerpo["desde"], cuerpo["hasta"]) == ("2026-11-16", "2026-11-22")


def test_periodo_sin_fecha_usa_hoy_en_hora_de_peru(client_con_sesion, monkeypatch):
    import app.sistemas.campo.cosecha.api as api

    class Reloj(datetime):
        @classmethod
        def now(cls, tz=None):
            # 10/12 a las 02:00 UTC = 9/12 a las 21:00 en Lima (UTC-5)
            return datetime(2026, 12, 10, 2, 0, tzinfo=UTC).astimezone(tz)

    monkeypatch.setattr(api, "datetime", Reloj)
    cuerpo = client_con_sesion.get("/api/campo/cosecha/periodo?tipo=dia").json()
    assert cuerpo["hoy"] == "2026-12-09"
    assert (cuerpo["desde"], cuerpo["hasta"]) == ("2026-12-09", "2026-12-09")


def test_periodo_tipo_invalido(client_con_sesion):
    assert client_con_sesion.get("/api/campo/cosecha/periodo?tipo=decada").status_code == 422


# --- /filtros ---


def test_filtros_arma_etapa_modulo_lote(con_fabric):
    res = con_fabric(FabricFalso()).get("/api/campo/cosecha/filtros")
    assert res.status_code == 200
    assert res.json() == {
        "etapas": [
            {
                "etapa": "Etapa 1",
                "modulos": [
                    {"modulo": "Módulo 02", "lotes": [39, 41]},
                    {"modulo": "Módulo 04", "lotes": [86, 88, 89, 95]},
                ],
            }
        ],
        "fecha_min": "2026-11-20",
        "fecha_max": "2026-11-20",
        "leido_en": "2026-12-10T15:30:00Z",
    }


def test_filtros_tabla_vacia(con_fabric):
    cuerpo = con_fabric(FabricFalso(filtros=[])).get("/api/campo/cosecha/filtros").json()
    assert cuerpo["etapas"] == []
    assert cuerpo["fecha_max"] is None


def test_filtros_etapa_vacia_va_al_final(con_fabric):
    filas = [
        {"etapa": None, "modulo": "Módulo 09", "lote": 1, "fecha_min": D, "fecha_max": D},
        {"etapa": "Etapa 1", "modulo": "Módulo 02", "lote": 39, "fecha_min": D, "fecha_max": D},
    ]
    cuerpo = con_fabric(FabricFalso(filtros=filas)).get("/api/campo/cosecha/filtros").json()
    assert [e["etapa"] for e in cuerpo["etapas"]] == ["Etapa 1", None]


# --- /kilos ---

URL = "/api/campo/cosecha/kilos?desde=2026-11-20&hasta=2026-11-20"


def test_kilos_suma_por_etapa_modulo_y_lote(con_fabric):
    res = con_fabric(FabricFalso()).get(URL)
    assert res.status_code == 200
    cuerpo = res.json()
    assert cuerpo["total_kilos"] == 38934
    assert cuerpo["por_etapa"] == [{"etapa": "Etapa 1", "kilos": 38934}]
    assert cuerpo["por_modulo"] == [
        {"etapa": "Etapa 1", "modulo": "Módulo 02", "kilos": 12054},
        {"etapa": "Etapa 1", "modulo": "Módulo 04", "kilos": 26880},
    ]
    assert [x["lote"] for x in cuerpo["por_lote"]] == [39, 41, 86, 88, 89, 95]
    assert cuerpo["ultima_fecha_con_datos"] == "2026-11-20"
    assert cuerpo["leido_en"] == "2026-12-10T15:30:00Z"
    assert cuerpo["filtros"] == {"etapa": None, "modulo": None, "lote": None}


def test_kilos_periodo_va_como_parametros_con_between(con_fabric):
    falso = FabricFalso()
    con_fabric(falso).get(URL)
    plantilla, parametros, nombres = falso.llamada_kilos()
    assert "{fecha} BETWEEN ? AND ?" in plantilla
    assert parametros == (D, D)
    assert nombres["etapa"] == "ETAPA"


def test_kilos_filtros_van_como_parametros(con_fabric):
    falso = FabricFalso()
    malicioso = "M' OR '1'='1"
    res = con_fabric(falso).get(f"{URL}&etapa=Etapa 1&modulo={malicioso}&lote=39")
    assert res.status_code == 200
    plantilla, parametros, _ = falso.llamada_kilos()
    assert parametros == (D, D, "Etapa 1", malicioso, 39)
    assert malicioso not in plantilla
    assert "{etapa} = ?" in plantilla and "{modulo} = ?" in plantilla and "{lote} = ?" in plantilla


def test_kilos_sin_filtros_no_agrega_condiciones(con_fabric):
    falso = FabricFalso()
    con_fabric(falso).get(URL)
    plantilla, _, _ = falso.llamada_kilos()
    assert "{etapa} = ?" not in plantilla


def test_kilos_sin_datos_en_el_periodo(con_fabric):
    cuerpo = con_fabric(FabricFalso(kilos=[])).get(URL).json()
    assert cuerpo["total_kilos"] == 0
    assert cuerpo["por_etapa"] == [] and cuerpo["por_lote"] == []
    assert cuerpo["ultima_fecha_con_datos"] == "2026-11-20"


@pytest.mark.parametrize(
    ("consulta", "mensaje"),
    [
        ("desde=2026-11-21&hasta=2026-11-20", "posterior"),
        ("desde=2025-01-01&hasta=2026-11-20", "un año"),
    ],
)
def test_kilos_rango_invalido(con_fabric, consulta, mensaje):
    falso = FabricFalso()
    res = con_fabric(falso).get(f"/api/campo/cosecha/kilos?{consulta}")
    assert res.status_code == 422
    assert mensaje in res.json()["detail"]
    assert falso.llamadas == []  # no llega a Fabric


@pytest.mark.parametrize(
    "consulta",
    [
        "hasta=2026-11-20",  # falta desde
        "desde=20/11/2026&hasta=2026-11-20",  # formato de fecha
        "desde=2026-11-20&hasta=2026-11-20&lote=-1",
        "desde=2026-11-20&hasta=2026-11-20&lote=abc",
        "desde=2026-11-20&hasta=2026-11-20&modulo=" + "x" * 101,
    ],
)
def test_kilos_parametros_invalidos(con_fabric, consulta):
    falso = FabricFalso()
    assert con_fabric(falso).get(f"/api/campo/cosecha/kilos?{consulta}").status_code == 422
    assert falso.llamadas == []


def test_kilos_si_fabric_falla_responde_503(con_fabric):
    res = con_fabric(FabricFalso(error=ErrorDatos("No se pudieron leer los datos."))).get(URL)
    assert res.status_code == 503
    assert res.json() == {"detail": "No se pudieron leer los datos."}
