"""Nombres de las tablas y columnas oro que usa el sistema Campo.

ÚNICO lugar donde se definen. Son provisionales: si en Fabric cambia un nombre, se
cambia la variable de entorno (prefijo CAMPO_) y se reinicia el backend, sin tocar
código. Los valores por defecto son los nombres actuales de Fabric.

Cada nombre se valida al arrancar: un nombre mal escrito frena la app con un error
claro, en lugar de fallar recién en la primera consulta.
"""

from functools import lru_cache
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.core.datos import validar_columna, validar_tabla


class CampoSettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="CAMPO_", env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    # Producción diaria: una fila por fecha + etapa + módulo + lote.
    # Jerarquía: una etapa agrupa módulos; cada lote pertenece a un solo módulo.
    tabla_produccion: str = "esquemas_jabasDiarias.gold_agritracer_produccion"
    col_fecha: str = "FECHA"
    col_etapa: str = "ETAPA"
    col_modulo: str = "MODULO"
    col_lote: str = "LOTE"
    col_kilos: str = "TOTAL_KILOS"

    # Zona horaria de los campos: define qué es "hoy" (el servidor en Azure usa UTC).
    zona_horaria: str = "America/Lima"

    @field_validator("tabla_produccion")
    @classmethod
    def _tabla(cls, v: str) -> str:
        return validar_tabla(v)

    @field_validator("col_fecha", "col_etapa", "col_modulo", "col_lote", "col_kilos")
    @classmethod
    def _columna(cls, v: str) -> str:
        return validar_columna(v)

    @field_validator("zona_horaria")
    @classmethod
    def _zona(cls, v: str) -> str:
        try:
            ZoneInfo(v)
        except (ZoneInfoNotFoundError, ValueError) as exc:
            raise ValueError(f"Zona horaria desconocida: {v!r} (p. ej. America/Lima)") from exc
        return v

    @property
    def zona(self) -> ZoneInfo:
        return ZoneInfo(self.zona_horaria)


@lru_cache
def get_campo_settings() -> CampoSettings:
    return CampoSettings()
