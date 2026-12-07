# Centro de Reportería TCP

App web de reportería de **solo lectura** para el directorio y los gerentes de FGF Trapani.
Lee la capa oro de Microsoft Fabric y muestra los reportes de cada sistema (hoy: Campo).

- **Frontend:** React + TypeScript (Vite) → `frontend/`
- **Backend:** Python + FastAPI + Pydantic → `backend/`

Documentación:

- [`docs/arquitectura.md`](docs/arquitectura.md): estructura, reglas de segmentación y cómo
  sumar sistemas o reportes.
- [`docs/requisitos.md`](docs/requisitos.md): requisitos, decisiones tomadas y alcance del MVP.

## Desarrollo local

Puertos propios de esta app, para no chocar con otros proyectos: backend **8100**,
frontend **5180**, build de producción en Docker **8180**. Los contenedores se llaman
`reporteria-tcp-*` (producción) y `reporteria-tcp-dev-*` (desarrollo).

**Backend** (http://localhost:8100, documentación de la API en http://localhost:8100/api/docs):

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Linux/macOS: source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
uvicorn app.main:app --reload --port 8100
```

**Frontend** (http://localhost:5180):

```bash
cd frontend
npm install
npm run dev
```

Vite redirige `/api/*` al backend, así que en desarrollo no hace falta configurar CORS.

O todo con Docker y recarga automática:

```bash
docker compose -f docker-compose.dev.yml up
```

## Tests y controles

```bash
cd backend && ruff check . && lint-imports && pytest
cd frontend && npm run lint && npm run build
```

`lint-imports` (backend) y `npm run lint` (frontend) controlan las **reglas de segmentación**:
`core` no conoce a ningún sistema y un sistema no importa código de otro. La CI corre todo
esto en cada push y pull request.

## Despliegue

El destino es Azure (App Service para el backend y Static Web Apps para el frontend); todavía
no está configurado. Para probar una build de producción en local:

```bash
docker compose up -d --build
```

La app queda en http://localhost:8180 (cambiar con `APP_PORT`). nginx sirve el frontend y
redirige `/api/` al backend.
