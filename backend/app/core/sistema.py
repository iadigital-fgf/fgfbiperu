"""Contrato que cumple cada sistema de negocio (campo, fábrica, ...).

`core` define la forma; cada paquete de `app/sistemas/` la completa y
`app/registro.py` los junta. Así `core` no conoce ningún sistema concreto y un
sistema nuevo no obliga a tocar el código existente.
"""

import re
from dataclasses import dataclass, field

from fastapi import APIRouter

_ID = re.compile(r"^[a-z][a-z0-9_]*$")


@dataclass(frozen=True)
class Seccion:
    """Una pantalla de reportes dentro de un sistema.

    `id` es el identificador de permiso: se le antepone el id del sistema
    (p. ej. sección "cosecha" del sistema "campo" → permiso "campo.cosecha").
    """

    id: str
    nombre: str
    descripcion: str = ""

    def __post_init__(self) -> None:
        if not _ID.match(self.id):
            raise ValueError(f"Id de sección inválido: {self.id!r} (minúsculas, números y _)")


@dataclass(frozen=True)
class Sistema:
    """Un sistema de negocio: sus secciones y sus endpoints.

    El router se monta en `{api_prefix}/{id}`, así cada sistema tiene su espacio
    de URLs propio y no puede pisar los de otro.
    """

    id: str
    nombre: str
    descripcion: str = ""
    secciones: tuple[Seccion, ...] = ()
    router: APIRouter = field(default_factory=APIRouter)

    def __post_init__(self) -> None:
        if not _ID.match(self.id):
            raise ValueError(f"Id de sistema inválido: {self.id!r} (minúsculas, números y _)")
        ids = [s.id for s in self.secciones]
        if len(ids) != len(set(ids)):
            raise ValueError(f"Secciones repetidas en el sistema {self.id!r}")

    def permiso(self, seccion: Seccion | None = None) -> str:
        """Identificador de permiso del sistema completo o de una de sus secciones."""
        return self.id if seccion is None else f"{self.id}.{seccion.id}"
