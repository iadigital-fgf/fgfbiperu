"""Endpoints del reporte de cosecha (capa HTTP).

- GET /cosecha/periodo  → desde–hasta de un período (día, semana, mes, ...).
- GET /cosecha/filtros  → etapas, módulos y lotes con datos, y el rango de fechas.
- GET /cosecha/kilos    → kilos del período: total y por etapa, módulo y lote.

Este archivo solo recibe y valida parámetros, y responde. El resto está separado:
  consultas.py → SQL (qué se le pide a la fuente de datos)
  servicio.py  → armado de las respuestas (sumas por la jerarquía)
  periodos.py  → reglas de los períodos
  modelos.py   → forma de las respuestas
Todos los endpoints requieren sesión.
"""

from datetime import date, datetime
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

from app.core.datos import FuenteDatosDep
from app.core.seguridad import UsuarioActual
from app.sistemas.campo.config import get_campo_settings
from app.sistemas.campo.cosecha import consultas, servicio
from app.sistemas.campo.cosecha.modelos import Filtros, FiltrosKilos, Periodo, ReporteKilos
from app.sistemas.campo.cosecha.periodos import TipoPeriodo, rango, validar_rango

router = APIRouter(prefix="/cosecha")


@router.get("/periodo", response_model=Periodo)
def periodo(
    usuario: UsuarioActual,
    tipo: TipoPeriodo,
    fecha: Annotated[date | None, Query(description="Por defecto, hoy (hora de Perú).")] = None,
) -> Periodo:
    """Rango desde–hasta del período de `tipo` que contiene a `fecha`."""
    hoy = datetime.now(get_campo_settings().zona).date()
    desde, hasta = rango(tipo, fecha or hoy)
    return Periodo(tipo=tipo, desde=desde, hasta=hasta, hoy=hoy)


@router.get("/filtros", response_model=Filtros)
def filtros(usuario: UsuarioActual, fuente: FuenteDatosDep) -> Filtros:
    """Etapas → módulos → lotes que tienen datos, y la primera y última fecha."""
    return servicio.armar_filtros(consultas.leer_jerarquia(fuente, get_campo_settings()))


@router.get("/kilos", response_model=ReporteKilos)
def kilos(
    usuario: UsuarioActual,
    fuente: FuenteDatosDep,
    desde: date,
    hasta: date,
    etapa: Annotated[str | None, Query(min_length=1, max_length=100)] = None,
    modulo: Annotated[str | None, Query(min_length=1, max_length=100)] = None,
    lote: Annotated[int | None, Query(ge=0)] = None,
) -> ReporteKilos:
    """Kilos del período desde–hasta (ambos incluidos), con filtros opcionales."""
    try:
        validar_rango(desde, hasta)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    cfg = get_campo_settings()
    filtros_kilos = FiltrosKilos(etapa=etapa, modulo=modulo, lote=lote)
    kilos_por_lote = consultas.leer_kilos_por_lote(fuente, cfg, desde, hasta, filtros_kilos)
    ultima = servicio.ultima_fecha(consultas.leer_jerarquia(fuente, cfg).filas)
    return servicio.armar_reporte(desde, hasta, filtros_kilos, kilos_por_lote, ultima)
