"""Registro de sistemas activos.

ÚNICO lugar donde se enumeran los sistemas. Para sumar uno nuevo (p. ej.
fábrica): crear `app/sistemas/fabrica/` con su `SISTEMA` y agregarlo acá.
"""

from app.core.sistema import Sistema
from app.sistemas import campo

SISTEMAS: tuple[Sistema, ...] = (campo.SISTEMA,)
