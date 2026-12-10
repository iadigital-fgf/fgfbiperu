"""Acceso a datos: lectura de la capa oro de Microsoft Fabric.

Uso desde un sistema:

    from app.core.datos import FabricDep

    @router.get("/algo")
    def algo(usuario: UsuarioActual, fabric: FabricDep):
        filas = fabric.consultar(
            "SELECT SUM({kilos}) AS kilos FROM {tabla} WHERE {fecha} BETWEEN ? AND ?",
            (desde, hasta),
            nombres={"tabla": cfg.tabla, "kilos": cfg.col_kilos, "fecha": cfg.col_fecha},
        )
"""

from app.core.datos.fabric import (
    ErrorDatos,
    Fabric,
    FabricDep,
    FabricNoConfigurado,
    Fila,
    get_fabric,
    manejar_error_datos,
)
from app.core.datos.identificadores import IdentificadorInvalido, validar_columna, validar_tabla

__all__ = [
    "ErrorDatos",
    "Fabric",
    "FabricDep",
    "FabricNoConfigurado",
    "Fila",
    "IdentificadorInvalido",
    "get_fabric",
    "manejar_error_datos",
    "validar_columna",
    "validar_tabla",
]
