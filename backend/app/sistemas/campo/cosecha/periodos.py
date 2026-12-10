"""Períodos del reporte de cosecha: cada uno se reduce a un rango desde–hasta.

ÚNICO lugar con estas reglas (acordadas con el negocio). La pantalla pide el rango
al backend en vez de calcularlo, así si una regla cambia se toca solo acá.

- día:        la fecha elegida.
- semana:     de lunes a domingo.
- mes:        del 1 al último día.
- trimestre:  calendario (ene–mar, abr–jun, jul–sep, oct–dic).
- semestre:   calendario (ene–jun, jul–dic).
- campaña:    de febrero a diciembre. En enero (no hay cosecha) corresponde a la
              campaña que terminó en diciembre.
- personalizado: no pasa por acá; el usuario elige desde y hasta.

Los rangos son cerrados: se consultan con BETWEEN desde AND hasta.
"""

from calendar import monthrange
from datetime import date, timedelta
from enum import StrEnum

MES_INICIO_CAMPANIA = 2  # febrero; termina en diciembre
MAX_DIAS_RANGO = 366  # un año como máximo (366 por los bisiestos)


class TipoPeriodo(StrEnum):
    dia = "dia"
    semana = "semana"
    mes = "mes"
    trimestre = "trimestre"
    semestre = "semestre"
    campania = "campania"


def _fin_de_mes(anio: int, mes: int) -> date:
    return date(anio, mes, monthrange(anio, mes)[1])


def rango(tipo: TipoPeriodo, fecha: date) -> tuple[date, date]:
    """Devuelve (desde, hasta) del período de `tipo` que contiene a `fecha`."""
    if tipo is TipoPeriodo.dia:
        return fecha, fecha
    if tipo is TipoPeriodo.semana:
        lunes = fecha - timedelta(days=fecha.weekday())  # weekday(): lunes = 0
        return lunes, lunes + timedelta(days=6)
    if tipo is TipoPeriodo.mes:
        return fecha.replace(day=1), _fin_de_mes(fecha.year, fecha.month)
    if tipo is TipoPeriodo.trimestre:
        inicio = 3 * ((fecha.month - 1) // 3) + 1
        return date(fecha.year, inicio, 1), _fin_de_mes(fecha.year, inicio + 2)
    if tipo is TipoPeriodo.semestre:
        inicio = 1 if fecha.month <= 6 else 7
        return date(fecha.year, inicio, 1), _fin_de_mes(fecha.year, inicio + 5)
    # campaña
    anio = fecha.year if fecha.month >= MES_INICIO_CAMPANIA else fecha.year - 1
    return date(anio, MES_INICIO_CAMPANIA, 1), date(anio, 12, 31)


def validar_rango(desde: date, hasta: date) -> None:
    """Valida un rango elegido por el usuario. Lanza ValueError con un mensaje claro."""
    if desde > hasta:
        raise ValueError("La fecha 'desde' no puede ser posterior a 'hasta'.")
    if (hasta - desde).days + 1 > MAX_DIAS_RANGO:
        raise ValueError("El período no puede superar un año.")
