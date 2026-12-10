"""Consultas del reporte de cosecha: qué se le pide a la fuente de datos.

ÚNICO archivo del reporte con SQL. Reglas:
- Las plantillas son texto fijo del código. Los filtros opcionales se agregan con
  fragmentos fijos, nunca con texto que venga del usuario.
- Los valores (fechas, etapa, módulo, lote) viajan siempre como parámetros `?`.
- Los nombres de tabla y columnas salen de la configuración (CAMPO_*).
- Las sumas pesadas las hace la fuente (SUM ... GROUP BY).
"""

from datetime import date
from typing import Any, LiteralString

from app.core.datos import FuenteDatos, Lectura
from app.sistemas.campo.config import CampoSettings
from app.sistemas.campo.cosecha.modelos import FiltrosKilos


def _nombres(cfg: CampoSettings) -> dict[str, str]:
    return {
        "tabla": cfg.tabla_produccion,
        "fecha": cfg.col_fecha,
        "etapa": cfg.col_etapa,
        "modulo": cfg.col_modulo,
        "lote": cfg.col_lote,
        "kilos": cfg.col_kilos,
    }


def leer_jerarquia(fuente: FuenteDatos, cfg: CampoSettings) -> Lectura:
    """Una fila por etapa + módulo + lote, con su primera y última fecha con datos."""
    return fuente.leer(
        "SELECT {etapa} AS etapa, {modulo} AS modulo, {lote} AS lote, "
        "MIN({fecha}) AS fecha_min, MAX({fecha}) AS fecha_max "
        "FROM {tabla} GROUP BY {etapa}, {modulo}, {lote}",
        nombres=_nombres(cfg),
    )


def leer_kilos_por_lote(
    fuente: FuenteDatos,
    cfg: CampoSettings,
    desde: date,
    hasta: date,
    filtros: FiltrosKilos,
) -> Lectura:
    """Kilos por etapa + módulo + lote entre `desde` y `hasta` (ambos incluidos)."""
    condiciones: LiteralString = "{fecha} BETWEEN ? AND ?"
    parametros: list[Any] = [desde, hasta]
    if filtros.etapa is not None:
        condiciones += " AND {etapa} = ?"
        parametros.append(filtros.etapa)
    if filtros.modulo is not None:
        condiciones += " AND {modulo} = ?"
        parametros.append(filtros.modulo)
    if filtros.lote is not None:
        condiciones += " AND {lote} = ?"
        parametros.append(filtros.lote)

    return fuente.leer(
        "SELECT {etapa} AS etapa, {modulo} AS modulo, {lote} AS lote, "
        "SUM({kilos}) AS kilos FROM {tabla} WHERE " + condiciones + " "
        "GROUP BY {etapa}, {modulo}, {lote}",
        parametros,
        nombres=_nombres(cfg),
    )
