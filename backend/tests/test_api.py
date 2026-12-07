from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_create_and_list_items():
    res = client.post("/api/items", json={"name": "Palta", "price": 12.5})
    assert res.status_code == 201
    created = res.json()
    assert created["name"] == "Palta"

    res = client.get("/api/items")
    assert created in res.json()


def test_create_item_validation_error():
    res = client.post("/api/items", json={"name": "", "price": -1})
    assert res.status_code == 422
