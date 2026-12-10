"""Lógica del reporte de cosecha: arma las respuestas a partir de las filas leídas.

No conoce HTTP ni SQL: recibe filas y devuelve modelos. Por eso se testea sola.

Jerarquía: etapa → módulo → lote (cada lote pertenece a un solo módulo). La fuente
devuelve subtotales por lote; acá se suman hacia módulo, etapa y total.
"""

from collections.abc import Iterable
from datetime import date

from app.core.datos import Fila, Lectura
from app.sistemas.campo.cosecha.modelos import (
    EtapaFiltro,
    Filtros,
    FiltrosKilos,
    KilosEtapa,
    KilosLote,
    KilosModulo,
    ModuloFiltro,
    ReporteKilos,
)


def _orden(*valores: object) -> tuple:
    """Clave de orden que manda los vacíos (None) al final."""
    return tuple((v is None, v if v is not None else 0) for v in valores)


def ultima_fecha(jerarquia: Iterable[Fila]) -> date | None:
    """Última fecha con datos de toda la tabla."""
    return max((f["fecha_max"] for f in jerarquia if f["fecha_max"] is not None), default=None)


def armar_filtros(jerarquia: Lectura) -> Filtros:
    """Árbol etapa → módulos → lotes, y la primera y última fecha con datos."""
    arbol: dict[str | None, dict[str | None, set[int | None]]] = {}
    for f in jerarquia.filas:
        arbol.setdefault(f["etapa"], {}).setdefault(f["modulo"], set()).add(f["lote"])

    etapas = [
        EtapaFiltro(
            etapa=etapa,
            modulos=[
                ModuloFiltro(modulo=modulo, lotes=sorted(lotes, key=_orden))
                for modulo, lotes in sorted(modulos.items(), key=lambda m: _orden(m[0]))
            ],
        )
        for etapa, modulos in sorted(arbol.items(), key=lambda e: _orden(e[0]))
    ]
    return Filtros(
        etapas=etapas,
        fecha_min=min(
            (f["fecha_min"] for f in jerarquia.filas if f["fecha_min"] is not None),
            default=None,
        ),
        fecha_max=ultima_fecha(jerarquia.filas),
        leido_en=jerarquia.leido_en,
    )


def armar_reporte(
    desde: date,
    hasta: date,
    filtros: FiltrosKilos,
    kilos_por_lote: Lectura,
    ultima_fecha_con_datos: date | None,
) -> ReporteKilos:
    """Total y desgloses por etapa, módulo y lote a partir de los subtotales por lote."""
    por_lote = sorted(
        (
            KilosLote(etapa=f["etapa"], modulo=f["modulo"], lote=f["lote"], kilos=f["kilos"] or 0)
            for f in kilos_por_lote.filas
        ),
        key=lambda k: _orden(k.etapa, k.modulo, k.lote),
    )

    modulos: dict[tuple[str | None, str | None], int] = {}
    etapas: dict[str | None, int] = {}
    for k in por_lote:
        modulos[(k.etapa, k.modulo)] = modulos.get((k.etapa, k.modulo), 0) + k.kilos
        etapas[k.etapa] = etapas.get(k.etapa, 0) + k.kilos

    return ReporteKilos(
        desde=desde,
        hasta=hasta,
        filtros=filtros,
        total_kilos=sum(etapas.values()),
        por_etapa=[
            KilosEtapa(etapa=e, kilos=v)
            for e, v in sorted(etapas.items(), key=lambda i: _orden(i[0]))
        ],
        por_modulo=[
            KilosModulo(etapa=e, modulo=m, kilos=v)
            for (e, m), v in sorted(modulos.items(), key=lambda i: _orden(*i[0]))
        ],
        por_lote=por_lote,
        ultima_fecha_con_datos=ultima_fecha_con_datos,
        leido_en=kilos_por_lote.leido_en,
    )
