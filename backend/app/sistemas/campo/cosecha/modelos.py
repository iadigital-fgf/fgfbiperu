"""Modelos del reporte de cosecha: los filtros que llegan y las respuestas de la API.

Son el contrato con la pantalla: de acá sale la documentación de /docs. Cambiar un
campo de una respuesta es cambiar ese contrato.
"""

from datetime import date, datetime

from pydantic import BaseModel

from app.sistemas.campo.cosecha.periodos import TipoPeriodo


class FiltrosKilos(BaseModel):
    """Filtros opcionales del reporte. Vacío (None) = todos."""

    etapa: str | None = None
    modulo: str | None = None
    lote: int | None = None


class Periodo(BaseModel):
    tipo: TipoPeriodo
    desde: date
    hasta: date
    hoy: date


class ModuloFiltro(BaseModel):
    modulo: str | None
    lotes: list[int | None]


class EtapaFiltro(BaseModel):
    etapa: str | None
    modulos: list[ModuloFiltro]


class Filtros(BaseModel):
    etapas: list[EtapaFiltro]
    fecha_min: date | None
    fecha_max: date | None
    leido_en: datetime


class KilosEtapa(BaseModel):
    etapa: str | None
    kilos: int


class KilosModulo(BaseModel):
    etapa: str | None
    modulo: str | None
    kilos: int


class KilosLote(BaseModel):
    etapa: str | None
    modulo: str | None
    lote: int | None
    kilos: int


class ReporteKilos(BaseModel):
    desde: date
    hasta: date
    filtros: FiltrosKilos
    total_kilos: int
    por_etapa: list[KilosEtapa]
    por_modulo: list[KilosModulo]
    por_lote: list[KilosLote]
    # Última fecha con datos en la tabla (sin filtros): para avisar "sin datos para hoy".
    ultima_fecha_con_datos: date | None
    leido_en: datetime
