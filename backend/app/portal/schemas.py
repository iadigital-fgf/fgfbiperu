from pydantic import BaseModel


class Salud(BaseModel):
    status: str
    version: str


class MenuSeccion(BaseModel):
    id: str
    nombre: str
    descripcion: str


class MenuSistema(BaseModel):
    id: str
    nombre: str
    descripcion: str
    secciones: list[MenuSeccion]
