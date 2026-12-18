# Centro de Reportería TCP

App web de reportería de **solo lectura** para el directorio y los gerentes de FGF Trapani.
Lee la capa oro de Microsoft Fabric y muestra los reportes de cada sistema (hoy: Campo).

- **Frontend:** React + TypeScript (Vite) con Mantine, Apache ECharts, Lucide y TanStack Query → `frontend/`
- **Backend:** Python + FastAPI + Pydantic → `backend/`

Documentación:

- [`docs/arquitectura.md`](docs/arquitectura.md): estructura, stack tecnológico, reglas de
  segmentación, plan de evolución del frontend y cómo sumar sistemas o reportes.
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

## Login con Google

1. Pedir el **Client ID de OAuth** (Google Cloud Console → Credenciales → "ID de cliente de
   OAuth" → tipo *Aplicación web*) con estos **orígenes de JavaScript autorizados**:
   `http://localhost:5180` (desarrollo) y `http://localhost:8180` (build de producción local).
2. Backend: en `backend/.env` completar `GOOGLE_CLIENT_ID` y `SESION_CLAVE`
   (ver `backend/.env.example`; la clave se genera con
   `python -c "import secrets; print(secrets.token_urlsafe(48))"`).
3. Frontend: copiar `frontend/.env.example` a `frontend/.env.local` y completar
   `VITE_GOOGLE_CLIENT_ID` (el mismo Client ID).
4. Para el build de producción con Docker: copiar `.env.example` a `.env` en la raíz y
   completar `GOOGLE_CLIENT_ID`.

Sin Client ID, la app muestra la pantalla de login con el aviso "El login no está configurado".
Solo pueden entrar cuentas de Google Workspace de `fgftrapani.com` (se valida en el backend).

## Conexión a Fabric

El backend lee la capa oro por el SQL analytics endpoint del Lakehouse, en solo lectura.

1. En `backend/.env` completar `FABRIC_SERVIDOR` (Lakehouse → SQL analytics endpoint →
   Configuración → "SQL connection string") y `FABRIC_BASE` (ver `backend/.env.example`).
2. Elegir la credencial con `FABRIC_CREDENCIAL`:
   - `navegador` (backend corriendo en el equipo): en la primera consulta se abre el navegador
     para entrar con la cuenta de Microsoft. Se repite cada vez que se reinicia el backend.
   - `dispositivo` (backend en Docker, ya fijado en `docker-compose.dev.yml`): en los logs aparece
     un código para ingresar en https://microsoft.com/devicelogin.
   - `administrada`: identidad administrada de Azure. Es la única que acepta producción.
3. Probar: con sesión iniciada, abrir http://localhost:8100/api/campo/estado-datos. Devuelve
   la tabla, la cantidad de filas y el rango de fechas.

Los nombres de tablas y columnas de Campo (y la zona horaria, `CAMPO_ZONA_HORARIA`) se
cambian con las variables `CAMPO_*`, sin tocar
código. En el build de producción local (puerto 8180) no hay identidad administrada, así que
los datos de Fabric responden 503; el resto de la app funciona.

### Reporte de cosecha (API)

Con sesión iniciada (documentación interactiva en http://localhost:8100/docs):

| Endpoint | Qué devuelve |
|---|---|
| `GET /api/campo/cosecha/periodo?tipo=semana&fecha=2026-11-20` | Desde–hasta del período (`dia`, `semana`, `mes`, `trimestre`, `semestre`, `campania`). Sin `fecha`, usa hoy (hora de Perú). |
| `GET /api/campo/cosecha/filtros` | Etapas → módulos → lotes con datos, y primera y última fecha. |
| `GET /api/campo/cosecha/kilos?desde=2026-11-20&hasta=2026-11-20` | Kilos totales y por etapa, módulo y lote. Filtros opcionales: `etapa`, `modulo`, `lote`. |

Los resultados se guardan 15 minutos en memoria (`FABRIC_CACHE_MINUTOS`): la primera consulta
tarda alrededor de un segundo y las siguientes iguales, milisegundos.

### Reporte de cosecha (pantalla)

http://localhost:5180/campo/cosecha (todavía no figura en el menú). Muestra el total de kilos,
un gráfico de barras por etapa, módulo o lote, y una tabla con la jerarquía etapa → módulo →
lote y sus subtotales. El período (día, semana, mes, trimestre, semestre, campaña o
personalizado) y los filtros quedan en la URL, por ejemplo
`/campo/cosecha?tipo=semana&fecha=2026-11-20&modulo=Módulo 02`.

## Tests y controles

```bash
cd backend && ruff check . && lint-imports && pytest
cd frontend && npm run lint && npm test && npm run build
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
