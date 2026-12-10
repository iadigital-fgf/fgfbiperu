"""Interfaz de la fuente de datos que usan los reportes.

Los sistemas dependen de esta interfaz, nunca de una implementación concreta:
- Hoy la implementa `Fabric` (SQL analytics endpoint, core/datos/fabric.py).
- Un plan B (p. ej. leer OneLake si Fabric no responde) sería otra clase con los mismos
  dos métodos: ningún reporte cambia.
- En los tests se reemplaza por una fuente falsa, sin red.

Qué se pide a cualquier implementación:
- Solo lectura: rechazar lo que no sea SELECT/WITH de una sentencia.
- Valores siempre como parámetros `?`; nombres de tablas y columnas por `nombres`
  (de la configuración, validados y entre corchetes).
- Si falla, lanzar `ErrorDatos` con un mensaje apto para el usuario.
"""

from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime
from typing import Any, LiteralString, Protocol, runtime_checkable

Fila = dict[str, Any]


@dataclass(frozen=True)
class Lectura:
    """Resultado de `FuenteDatos.leer`: las filas y cuándo se leyeron (UTC).

    Si el resultado salió de la caché, `leido_en` es la hora de la lectura original:
    así la pantalla puede mostrar "datos al HH:MM" sin engañar. Las filas las comparte
    la caché: no modificarlas.
    """

    filas: list[Fila]
    leido_en: datetime


class ErrorDatos(Exception):
    """No se pudieron leer los datos. El mensaje se puede mostrar al usuario."""


@runtime_checkable
class FuenteDatos(Protocol):
    def consultar(
        self,
        plantilla: LiteralString,
        parametros: Sequence[Any] = (),
        nombres: Mapping[str, str] | None = None,
    ) -> list[Fila]:
        """Consulta sin caché (chequeos). Devuelve las filas como diccionarios."""
        ...

    def leer(
        self,
        plantilla: LiteralString,
        parametros: Sequence[Any] = (),
        nombres: Mapping[str, str] | None = None,
    ) -> Lectura:
        """Consulta con caché (reportes). Devuelve las filas y la hora de lectura."""
        ...
