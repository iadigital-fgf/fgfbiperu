"""Nombres de las tablas y columnas oro que usa el sistema Campo.

ÚNICO lugar donde se definen. Son provisionales: si en Fabric cambia un nombre, se
cambia la variable de entorno (prefijo CAMPO_) y se reinicia el backend, sin tocar
código. Los valores por defecto son los nombres actuales de Fabric.

Cada nombre se valida al arrancar: un nombre mal escrito frena la app con un error
claro, en lugar de fallar recién en la primera consulta.
"""

from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.core.datos import validar_columna, validar_tabla


class CampoSettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="CAMPO_", env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    # Producción diaria: una fila por fecha + módulo + lote.
    tabla_produccion: str = "esquemas_jabasDiarias.gold_agritracer_produccion"
    col_fecha: str = "FECHA"
    col_modulo: str = "MODULO"
    col_lote: str = "LOTE"
    col_kilos: str = "TOTAL_KILOS"

    @field_validator("tabla_produccion")
    @classmethod
    def _tabla(cls, v: str) -> str:
        return validar_tabla(v)

    @field_validator("col_fecha", "col_modulo", "col_lote", "col_kilos")
    @classmethod
    def _columna(cls, v: str) -> str:
        return validar_columna(v)


@lru_cache
def get_campo_settings() -> CampoSettings:
    return CampoSettings()
