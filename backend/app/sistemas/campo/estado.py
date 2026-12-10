"""Estado de los datos de Campo: comprueba la conexión con Fabric y la tabla oro.

Sirve para verificar la etapa de conexión y, más adelante, para mostrar en la
pantalla hasta qué fecha hay datos. Requiere sesión.

No reemplaza a /api/health: ese chequeo lo usan Docker y Azure cada pocos segundos
y no debe consultar Fabric (gastaría capacidad y dependería de un servicio externo).
"""

from datetime import date

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.datos import FuenteDatosDep
from app.core.seguridad import UsuarioActual
from app.sistemas.campo.config import get_campo_settings

router = APIRouter()


class EstadoDatos(BaseModel):
    tabla: str
    filas: int
    fecha_min: date | None
    fecha_max: date | None


@router.get("/estado-datos", response_model=EstadoDatos)
def estado_datos(usuario: UsuarioActual, fuente: FuenteDatosDep) -> EstadoDatos:
    """Cantidad de filas y rango de fechas de la tabla oro de producción."""
    cfg = get_campo_settings()
    filas = fuente.consultar(
        "SELECT COUNT(*) AS filas, MIN({fecha}) AS fecha_min, MAX({fecha}) AS fecha_max "
        "FROM {tabla}",
        nombres={"tabla": cfg.tabla_produccion, "fecha": cfg.col_fecha},
    )
    fila = filas[0]
    return EstadoDatos(
        tabla=cfg.tabla_produccion,
        filas=fila["filas"],
        fecha_min=fila["fecha_min"],
        fecha_max=fila["fecha_max"],
    )
