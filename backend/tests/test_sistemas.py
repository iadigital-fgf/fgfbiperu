"""Controla que el registro de sistemas y su contrato se mantengan sanos."""

import pytest
from fastapi import APIRouter
from fastapi.testclient import TestClient

from app.core.sistema import Seccion, Sistema
from app.main import create_app
from app.registro import SISTEMAS
from tests.conftest import iniciar_sesion


def test_ids_de_sistemas_unicos():
    ids = [s.id for s in SISTEMAS]
    assert len(ids) == len(set(ids))


def test_no_se_puede_registrar_dos_veces_el_mismo_sistema():
    s = Sistema(id="demo", nombre="Demo")
    with pytest.raises(ValueError):
        create_app((s, s))


@pytest.mark.parametrize("id_invalido", ["Campo", "campo-x", "1campo", "", "campo.cosecha"])
def test_ids_invalidos(id_invalido):
    with pytest.raises(ValueError):
        Sistema(id=id_invalido, nombre="X")
    with pytest.raises(ValueError):
        Seccion(id=id_invalido, nombre="X")


def test_secciones_repetidas():
    with pytest.raises(ValueError):
        Sistema(id="demo", nombre="Demo", secciones=(Seccion("a", "A"), Seccion("a", "B")))


def test_permisos():
    sec = Seccion("cosecha", "Cosecha")
    s = Sistema(id="campo", nombre="Campo", secciones=(sec,))
    assert s.permiso() == "campo"
    assert s.permiso(sec) == "campo.cosecha"


def test_cada_sistema_monta_sus_endpoints_bajo_su_prefijo():
    router = APIRouter()

    @router.get("/hola")
    def hola():
        return {"ok": True}

    sec = Seccion("prueba", "Prueba")
    app = create_app((Sistema(id="demo", nombre="Demo", secciones=(sec,), router=router),))
    client = TestClient(app)
    iniciar_sesion(client)

    assert client.get("/api/demo/hola").json() == {"ok": True}
    menu = client.get("/api/menu").json()
    assert menu[0]["id"] == "demo"
    assert menu[0]["secciones"][0]["id"] == "prueba"
