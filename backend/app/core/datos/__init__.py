"""Acceso a datos: lectura de la capa oro.

Los sistemas dependen de la interfaz `FuenteDatos` (hoy implementada por Fabric):

    from app.core.datos import FuenteDatosDep

    @router.get("/algo")
    def algo(usuario: UsuarioActual, fuente: FuenteDatosDep):
        lectura = fuente.leer(
            "SELECT SUM({kilos}) AS kilos FROM {tabla} WHERE {fecha} BETWEEN ? AND ?",
            (desde, hasta),
            nombres={"tabla": cfg.tabla, "kilos": cfg.col_kilos, "fecha": cfg.col_fecha},
        )
        lectura.filas     # filas como diccionarios (no modificarlas: las comparte la caché)
        lectura.leido_en  # cuándo se leyeron

`leer` usa la caché (reportes); `consultar` va siempre a la fuente (chequeos).
"""

from app.core.datos.fabric import (
    Fabric,
    FabricNoConfigurado,
    FuenteDatosDep,
    get_fabric,
    get_fuente_datos,
    manejar_error_datos,
)
from app.core.datos.fuente import ErrorDatos, Fila, FuenteDatos, Lectura
from app.core.datos.identificadores import IdentificadorInvalido, validar_columna, validar_tabla

__all__ = [
    "ErrorDatos",
    "Fabric",
    "FabricNoConfigurado",
    "Fila",
    "FuenteDatos",
    "FuenteDatosDep",
    "IdentificadorInvalido",
    "Lectura",
    "get_fabric",
    "get_fuente_datos",
    "manejar_error_datos",
    "validar_columna",
    "validar_tabla",
]
