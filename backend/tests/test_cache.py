"""Caché en memoria (core/datos/cache.py) y su uso en Fabric.leer.

Sin conexión a Fabric: el reloj y la conexión son falsos.
"""

import pytest

from app.core.datos import ErrorDatos
from app.core.datos.cache import CacheTTL
from tests.test_datos import armar


class Reloj:
    def __init__(self) -> None:
        self.ahora = 1000.0

    def __call__(self) -> float:
        return self.ahora


class Contador:
    """Función a cachear que cuenta cuántas veces se ejecutó."""

    def __init__(self, error: Exception | None = None) -> None:
        self.veces = 0
        self.error = error

    def __call__(self) -> int:
        self.veces += 1
        if self.error:
            raise self.error
        return self.veces


def test_devuelve_lo_guardado_mientras_esta_vigente():
    reloj, calc = Reloj(), Contador()
    cache = CacheTTL(segundos=900, maximo=10, reloj=reloj)
    assert cache.obtener("a", calc) == 1
    reloj.ahora += 899
    assert cache.obtener("a", calc) == 1
    assert calc.veces == 1


def test_vence_a_los_15_minutos():
    reloj, calc = Reloj(), Contador()
    cache = CacheTTL(segundos=900, maximo=10, reloj=reloj)
    cache.obtener("a", calc)
    reloj.ahora += 900
    assert cache.obtener("a", calc) == 2


def test_claves_distintas_no_se_mezclan():
    calc = Contador()
    cache = CacheTTL(segundos=900, maximo=10, reloj=Reloj())
    assert cache.obtener(("sql", (1,)), calc) == 1
    assert cache.obtener(("sql", (2,)), calc) == 2
    assert cache.obtener(("sql", (1,)), calc) == 1


def test_los_errores_no_se_guardan():
    cache = CacheTTL(segundos=900, maximo=10, reloj=Reloj())
    with pytest.raises(RuntimeError):
        cache.obtener("a", Contador(error=RuntimeError("fallo")))
    assert len(cache) == 0
    assert cache.obtener("a", Contador()) == 1


def test_al_llenarse_descarta_la_usada_hace_mas_tiempo():
    cache = CacheTTL(segundos=900, maximo=2, reloj=Reloj())
    cache.obtener("a", lambda: "A")
    cache.obtener("b", lambda: "B")
    cache.obtener("a", lambda: "otra")  # "a" se usó recién: "b" pasa a ser la más vieja
    cache.obtener("c", lambda: "C")
    assert len(cache) == 2
    assert cache.obtener("a", lambda: "nueva") == "A"
    assert cache.obtener("b", lambda: "nueva") == "nueva"


def test_con_cero_minutos_no_guarda():
    calc = Contador()
    cache = CacheTTL(segundos=0, maximo=10, reloj=Reloj())
    cache.obtener("a", calc)
    cache.obtener("a", calc)
    assert calc.veces == 2
    assert len(cache) == 0


# --- Fabric.leer ---


def test_leer_usa_la_cache_y_conserva_la_hora_de_lectura():
    fabric, registro = armar(columnas=("kilos",), filas=[(100,)])
    conexiones = []
    original = fabric._conectar
    fabric._conectar = lambda *a: conexiones.append(1) or original(*a)

    primera = fabric.leer("SELECT 1 AS kilos FROM t WHERE x = ?", ("M1",))
    segunda = fabric.leer("SELECT 1 AS kilos FROM t WHERE x = ?", ("M1",))
    assert primera.filas == [{"kilos": 100}]
    assert segunda is primera  # mismo resultado, misma hora de lectura
    assert primera.leido_en.tzinfo is not None
    assert len(conexiones) == 1


def test_leer_con_otros_parametros_vuelve_a_consultar():
    fabric, _ = armar(columnas=("kilos",), filas=[(100,)])
    conexiones = []
    original = fabric._conectar
    fabric._conectar = lambda *a: conexiones.append(1) or original(*a)

    fabric.leer("SELECT 1 AS kilos FROM t WHERE x = ?", ("M1",))
    fabric.leer("SELECT 1 AS kilos FROM t WHERE x = ?", ("M2",))
    assert len(conexiones) == 2


def test_leer_no_guarda_errores_de_fabric():
    fabric, _ = armar(error=RuntimeError("timeout"))
    with pytest.raises(ErrorDatos):
        fabric.leer("SELECT 1 AS n")
    assert len(fabric._cache) == 0


def test_leer_respeta_solo_lectura():
    fabric, _ = armar()
    with pytest.raises(ValueError):
        fabric.leer("DELETE FROM t")


def test_leer_sin_cache_si_esta_desactivada():
    fabric, _ = armar(fabric_cache_minutos=0)
    conexiones = []
    original = fabric._conectar
    fabric._conectar = lambda *a: conexiones.append(1) or original(*a)
    fabric.leer("SELECT 1 AS n")
    fabric.leer("SELECT 1 AS n")
    assert len(conexiones) == 2
