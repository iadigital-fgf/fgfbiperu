def test_health_no_requiere_sesion(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_menu_requiere_sesion(client):
    assert client.get("/api/menu").status_code == 401


def test_menu_lista_los_sistemas_registrados(client_con_sesion):
    res = client_con_sesion.get("/api/menu")
    assert res.status_code == 200
    assert "campo" in [s["id"] for s in res.json()]
