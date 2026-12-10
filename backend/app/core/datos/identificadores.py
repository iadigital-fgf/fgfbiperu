"""Nombres de tablas y columnas que vienen de la configuración.

Los VALORES de una consulta (fechas, módulo, lote) van siempre como parámetros `?`.
Los NOMBRES de tablas y columnas no se pueden pasar como parámetros: hay que
escribirlos en el SQL. Por eso solo se aceptan nombres de la configuración (nunca
del usuario), se validan con una regla estricta y se escriben entre corchetes.
"""

import re

_PARTE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")


class IdentificadorInvalido(ValueError):
    """Un nombre de tabla o columna de la configuración no cumple la regla."""


def validar_columna(nombre: str) -> str:
    """Valida un nombre de columna: letras, números y `_`, sin empezar por número."""
    if not _PARTE.match(nombre):
        raise IdentificadorInvalido(
            f"Nombre de columna inválido: {nombre!r} (solo letras sin tilde, números y _)"
        )
    return nombre


def validar_tabla(nombre: str) -> str:
    """Valida un nombre de tabla de dos o tres partes: esquema.tabla o base.esquema.tabla."""
    partes = nombre.split(".")
    if len(partes) not in (2, 3) or not all(_PARTE.match(p) for p in partes):
        raise IdentificadorInvalido(
            f"Nombre de tabla inválido: {nombre!r} (esperado esquema.tabla o base.esquema.tabla)"
        )
    return nombre


def citar(nombre: str) -> str:
    """Devuelve el nombre entre corchetes, parte por parte: esquema.tabla → [esquema].[tabla].

    Vuelve a validar, así un nombre que no pasó por `validar_*` tampoco llega al SQL.
    """
    partes = nombre.split(".")
    if not 1 <= len(partes) <= 3 or not all(_PARTE.match(p) for p in partes):
        raise IdentificadorInvalido(f"Nombre inválido para SQL: {nombre!r}")
    return ".".join(f"[{p}]" for p in partes)
