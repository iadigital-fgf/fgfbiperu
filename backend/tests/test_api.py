from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_menu_lista_los_sistemas_registrados():
    res = client.get("/api/menu")
    assert res.status_code == 200
    ids = [s["id"] for s in res.json()]
    assert "campo" in ids
