from pydantic import BaseModel


class Usuario(BaseModel):
    """Usuario autenticado, tal como viaja en la sesión y se expone en /api/me.

    En el paso de permisos se le suman los grupos / permisos del usuario.
    """

    email: str
    nombre: str
    foto: str | None = None
