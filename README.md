# fgfbiperu

- **Frontend:** React + TypeScript (Vite) → `frontend/`
- **Backend:** Python + FastAPI + Pydantic → `backend/`

## Estructura

```
.
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── routes/        # Endpoints (health, items)
│   │   │   └── router.py      # Router principal
│   │   ├── core/config.py     # Configuración con pydantic-settings
│   │   ├── schemas/           # Modelos Pydantic (request/response)
│   │   └── main.py            # App FastAPI
│   ├── tests/
│   ├── pyproject.toml
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/               # Cliente HTTP y tipos
│   │   └── App.tsx
│   ├── nginx.conf             # Sirve el build y hace proxy de /api
│   ├── vite.config.ts         # Proxy /api → backend en desarrollo
│   └── Dockerfile
├── docker-compose.yml         # Producción
├── docker-compose.dev.yml     # Desarrollo con hot reload
└── .github/workflows/ci.yml   # Lint, tests, build
```

## Desarrollo local

**Backend** (http://localhost:8000, docs en `/api/docs`):

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Linux/macOS: source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
uvicorn app.main:app --reload
```

**Frontend** (http://localhost:5173):

```bash
cd frontend
npm install
npm run dev
```

Vite redirige `/api/*` al backend, así que no hace falta configurar CORS en desarrollo.

O todo con Docker y hot reload:

```bash
docker compose -f docker-compose.dev.yml up
```

## Tests y lint

```bash
cd backend && ruff check . && pytest
cd frontend && npm run lint && npm run build
```

## Despliegue

```bash
docker compose up -d --build
```

La app queda en http://localhost:8080 (cambiar con `APP_PORT`).

- `frontend`: nginx sirve el build estático y hace proxy de `/api/` al servicio `backend`. Mismo origen, sin CORS.
- `backend`: uvicorn en el puerto 8000, solo accesible dentro de la red de Docker. Healthcheck en `/api/health`.
- Variables del backend en `backend/.env` (ver `backend/.env.example`).

Si el frontend se publica en otro dominio (CDN, Static Web Apps, etc.), construirlo con
`VITE_API_BASE_URL=https://api.ejemplo.com/api` y agregar ese origen a `CORS_ORIGINS` del backend.
