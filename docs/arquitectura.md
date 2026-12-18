# Arquitectura — Centro de Reportería TCP

App web de reportería de **solo lectura** para el directorio y los gerentes de FGF Trapani.
Los datos se procesan en Microsoft Fabric (arquitectura medallón) y la app **solo lee la
capa oro**. Toda la limpieza y la lógica de negocio que es igual para todos vive en Fabric.

Requisitos y decisiones de negocio: [`requisitos.md`](requisitos.md).

## 1. Vista general

```
Usuarios (directorio, gerentes)
   │
Frontend React + TypeScript (Azure Static Web Apps)
   │  login con Google, solo cuentas de fgftrapani.com
Backend FastAPI (Azure App Service)
   │  valida el token de Google y la sesión
   │  aplica permisos según grupos de Google Workspace
   │  ejecuta consultas SQL parametrizadas sobre la capa oro
   │  secretos en Azure Key Vault
Microsoft Fabric · SQL analytics endpoint del Lakehouse (solo lectura)
```

- El navegador **nunca** accede a los datos: el backend es la única barrera de autorización.
- Sistemas: **campo** (Agritracer) hoy; **fábrica** y otros más adelante.

## 2. Monolito modular

Una sola app (un repo, un despliegue) dividida en piezas con responsabilidades claras.
Es más simple y barata que microservicios, y cada sistema queda lo bastante aislado como
para extraerlo en el futuro si hiciera falta.

### Capas

Cada capa solo puede importar de las capas de abajo. Las reglas se **controlan
automáticamente** en la CI: si alguien las rompe, el build falla.

| Capa | Backend (`backend/app/`) | Frontend (`frontend/src/`) | Puede importar de |
|---|---|---|---|
| Composición | `main.py`, `registro.py` | `app/` | todo |
| Portal | `portal/` | `portal/` | `core` |
| Sistemas | `sistemas/<x>/` | `sistemas/<x>/` | `core` (nunca otro sistema ni `portal`) |
| Core | `core/` | `core/` | solo `core` |

- **`core/`**: lo transversal (configuración, contrato de sistemas, y más adelante seguridad,
  permisos, acceso a datos y auditoría). No conoce ningún sistema concreto.
- **`portal/`**: lo propio del portal (estado de la API, menú, página de inicio).
- **`sistemas/<x>/`**: cada sistema de negocio, autónomo. Si dos sistemas necesitan algo en
  común, ese algo se mueve a `core/`.
- **Composición**: el único lugar que conoce todas las piezas y las conecta.

Control: backend con [import-linter](https://import-linter.readthedocs.io/)
(contratos en `backend/pyproject.toml`, comando `lint-imports`); frontend con
`frontend/scripts/verificar-segmentacion.mjs` (corre dentro de `npm run lint`).

### Contrato de un sistema

**Backend** — `core/sistema.py` define `Sistema` y `Seccion`. Cada sistema expone una
constante `SISTEMA` con su id, nombre, secciones y router:

- El router se monta en `/api/<id>/...`: cada sistema tiene su espacio de URLs.
- El id de cada sección es su **identificador de permiso**: `campo.cosecha`, `campo.gente`, etc.

**Frontend** — `core/sistema.ts` define `SistemaFrontend`: el id y una función que carga
su código en forma perezosa (se descarga recién cuando el usuario entra al sistema). El
nombre y las secciones **no** se repiten en el frontend: los manda el backend en
`/api/menu`, que es la única fuente de verdad (y más adelante vendrá filtrado por permisos).

## 3. Cómo sumar cosas

### Un sistema nuevo (p. ej. fábrica)

1. Backend: crear `app/sistemas/fabrica/` con `modulo.py` (su `SISTEMA`) y `__init__.py`.
2. Backend: agregarlo a `SISTEMAS` en `app/registro.py`.
3. Frontend: crear `src/sistemas/fabrica/` con `index.ts` (manifiesto) y `Rutas.tsx`.
4. Frontend: agregarlo a `SISTEMAS` en `src/app/registro.ts`.

Nada del código existente cambia, salvo una línea en cada registro.

### Un reporte nuevo dentro de un sistema

1. Backend: crear la carpeta `sistemas/<x>/<seccion>/` con la misma forma que
   `campo/cosecha/` (ver §6, "Capas de un reporte") e incluir su router en el del sistema.
   Cuando tenga pantalla, declarar la `Seccion` en el `modulo.py` del sistema.
2. Frontend: agregar la `<Route path="<id-seccion>">` en `sistemas/<x>/Rutas.tsx`.

El menú lo toma solo del backend.

## 4. Estructura de carpetas

```
backend/
  app/
    main.py              Raíz de composición: arma la app y monta los sistemas
    registro.py          Lista de sistemas activos
    core/
      config.py          Configuración por variables de entorno
      sistema.py         Contrato Sistema / Seccion
      seguridad/         Token de Google, sesión (cookie) y UsuarioActual
      datos/             Lectura de Fabric (SQL analytics endpoint), caché y nombres SQL
    portal/
      api.py             /api/health, /api/menu
      auth.py            /api/auth/login, /api/auth/logout, /api/me
      schemas.py
    sistemas/
      campo/
        modulo.py        Declaración del sistema Campo
        config.py        Nombres de tablas y columnas oro de Campo (variables CAMPO_*)
        estado.py        /api/campo/estado-datos: filas y rango de fechas de la tabla oro
        cosecha/
          api.py         HTTP: /api/campo/cosecha/{periodo,filtros,kilos}
          consultas.py   SQL: lo que se le pide a la fuente de datos
          servicio.py    Armado de respuestas (sumas lote → módulo → etapa → total)
          modelos.py     Forma de los filtros y las respuestas
          periodos.py    Reglas de períodos (semana lun–dom, campaña feb–dic, ...)
  tests/
  pyproject.toml         Dependencias, ruff, pytest y contratos de import-linter

frontend/
  src/
    main.tsx             Punto de montaje
    app/                 Raíz de composición: App, rutas, registro de sistemas
    core/
      api/               Cliente HTTP único, proveedor de caché (TanStack Query) y tipos de la API
      auth/              Sesión, pantalla de login, RequiereSesion
      layout/            Shell (barra, menú lateral dinámico), contexto del menú, páginas de error
      ui/                Tema de Mantine, formatos (números, fechas), estados, gráficos (ECharts) y tabla jerárquica
      sistema.ts         Contrato SistemaFrontend
    portal/              Página de inicio del portal
    sistemas/
      campo/             Manifiesto, sub-rutas y páginas de Campo
  scripts/
    verificar-segmentacion.mjs
```

## 5. Autenticación

```
Navegador                       Backend                              Google
   │ botón de Google ──────────────────────────────────────────────▶ │
   │ ◀──────────────────────────────────────────── ID token (JWT) ── │
   │ POST /api/auth/login {credential} ─▶ verifica firma, aud, iss,
   │                                      email_verified, hd = fgftrapani.com
   │ ◀── cookie de sesión (HttpOnly) ──── emite su propia sesión (JWT firmado, 8 h)
   │ GET /api/... (cookie) ────────────▶ UsuarioActual: valida la cookie o 401
```

- **El backend decide.** El frontend solo muestra el botón; toda validación del token de Google
  (incluido el dominio, claim `hd`) se hace en `core/seguridad/google.py` con la librería oficial.
- **Sin Client ID no hay login.** Sin `audience`, la librería de Google no verificaría a quién va
  dirigido el token; por eso el backend rechaza todo si `GOOGLE_CLIENT_ID` no está configurado.
- **Sesión propia en cookie** (`core/seguridad/sesion.py`): JWT firmado con `SESION_CLAVE`,
  algoritmo fijo (HS256), emisor y vencimiento obligatorios.
  - `HttpOnly`: JavaScript no puede leerla (un script malicioso no roba la sesión).
  - `Secure` + prefijo `__Host-` en producción: solo HTTPS y no la pueden fijar subdominios.
  - `SameSite=Lax`: no viaja en POST desde otros sitios (protección contra CSRF). Además, los
    POST exigen `Content-Type: application/json`, que un formulario de otro sitio no puede enviar.
  - No se guarda en el servidor: vence sola. Cerrar sesión borra la cookie.
- **Proteger un endpoint** es declarar el parámetro `usuario: UsuarioActual`
  (`core/seguridad/dependencias.py`). Sin sesión válida responde 401 y el frontend vuelve al login.
- **Producción no arranca insegura:** sin `SESION_CLAVE` (32+ caracteres), sin `GOOGLE_CLIENT_ID`
  o con `COOKIE_SEGURA=false`, la configuración falla al iniciar.
- Frontend: `core/auth/` (proveedor de sesión, pantalla de login, `RequiereSesion`). El cliente
  HTTP avisa a la sesión ante cualquier 401.

## 6. Acceso a datos (Fabric)

```
Endpoint de un sistema ── fuente.leer(plantilla, parámetros, nombres) ──▶ core/datos
                                                                   │ caché en memoria (15 min)
                                                                   │ token de Entra ID
                                                                   ▼
                                SQL analytics endpoint del Lakehouse (solo lectura)
```

- **`leer` y `consultar`:** los reportes usan `leer`, que pasa por la caché y devuelve también
  la hora en que se leyeron los datos. `consultar` va siempre a Fabric (chequeos como
  `estado-datos`).
- **Caché:** en memoria del proceso, por consulta completa (SQL + parámetros). Cada resultado
  dura `FABRIC_CACHE_MINUTOS` (15) y se guardan como máximo `FABRIC_CACHE_MAX` (500); al
  llenarse se descarta el usado hace más tiempo. Los errores no se guardan. Como todos los
  usuarios ven los mismos datos, un resultado sirve para todos; cuando lleguen los permisos por
  grupo, la clave de la caché tiene que seguir siendo solo la consulta (los permisos filtran
  antes de consultar, no después).

- **Interfaz `FuenteDatos`** (`core/datos/fuente.py`): los sistemas dependen de ella, nunca
  de una implementación. Hoy la implementa `Fabric` (`core/datos/fabric.py`); un plan B (p. ej.
  OneLake) sería otra clase con los mismos dos métodos (`leer` y `consultar`), sin tocar los
  reportes. Los endpoints la reciben con la dependencia `FuenteDatosDep`; en los tests se
  reemplaza por una falsa.
- **Sin secretos:** el token lo da la identidad administrada del App Service
  (`FABRIC_CREDENCIAL=administrada`, la única aceptada en producción). En desarrollo se usa la
  cuenta propia: `navegador` en el equipo, `dispositivo` dentro de Docker. La credencial se crea
  en la primera consulta: la app arranca aunque Fabric no esté disponible.
- **Valores siempre como parámetros:** la plantilla SQL es texto fijo del código
  (`LiteralString`); fechas, módulo, lote, etc. viajan aparte como `?`.
- **Nombres de tablas y columnas** (no pueden ir como parámetros): salen solo de la
  configuración de cada sistema (p. ej. `sistemas/campo/config.py`, variables `CAMPO_*`), se
  validan al arrancar (letras, números y `_`) y se escriben entre corchetes. `core` no conoce
  los nombres de ningún sistema.
- **Solo lectura:** se rechazan plantillas que no empiecen con `SELECT`/`WITH` o que tengan más
  de una sentencia. Además, el endpoint no permite escribir en las tablas del Lakehouse y la
  identidad solo tiene permiso de lectura.
- **Errores:** si Fabric falla, el detalle queda en el log del servidor (sin los parámetros
  consultados) y el usuario recibe un 503 con un mensaje claro.
- **Timeouts:** de conexión y de consulta, configurables (`FABRIC_TIMEOUT_*`).
- `/api/health` **no** consulta Fabric: lo usan Docker y Azure cada pocos segundos. Para
  verificar los datos de Campo está `/api/campo/estado-datos` (requiere sesión).

### Capas de un reporte

Cada reporte se divide igual que `campo/cosecha/`, y cada capa solo conoce a la de abajo:

| Archivo | Responsabilidad | No sabe de |
|---|---|---|
| `api.py` | Recibir y validar parámetros, responder, códigos HTTP | SQL, sumas |
| `consultas.py` | El SQL (plantillas fijas, valores como `?`) | HTTP, armado de respuestas |
| `servicio.py` | Reglas de negocio: armar las respuestas a partir de las filas | HTTP, SQL |
| `modelos.py` | Forma de filtros y respuestas (contrato con la pantalla) | — |

Así cada parte se testea sola (el servicio, sin HTTP ni Fabric) y un reporte nuevo copia un
modelo ya ordenado.

### Reporte de cosecha

- La tabla oro tiene una fila por fecha + etapa + módulo + lote. Jerarquía: etapa → módulo →
  lote (cada lote pertenece a un solo módulo).
- Fabric suma por lote (`SUM ... GROUP BY`) en una sola consulta; el backend suma esos
  subtotales hacia módulo, etapa y total.
- Todo período es un rango cerrado `BETWEEN desde AND hasta`. Las reglas (semana lunes a
  domingo, mes, trimestre y semestre calendario, campaña febrero–diciembre) están solo en
  `cosecha/periodos.py`; la pantalla le pide el rango al backend. "Hoy" se calcula en la zona
  horaria de los campos (`CAMPO_ZONA_HORARIA`, por defecto `America/Lima`).
- Los filtros opcionales se agregan con fragmentos SQL fijos del código; sus valores van como
  parámetros. Rango máximo: un año.
- **Pantalla** (`frontend/src/sistemas/campo/cosecha/`, ruta `/campo/cosecha`): pide el rango a
  `/periodo` (nunca lo calcula), las opciones de los filtros a `/filtros` y los kilos a `/kilos`.
  El resultado es un gráfico de barras con selector de nivel (etapa, módulo o lote) y una sola
  tabla jerárquica con subtotales. Período y filtros viven en la URL, así recargar o compartir
  el enlace muestra lo mismo; lo que llega por la URL se valida en forma y contra el catálogo de
  `/filtros`. Una consulta nueva cancela la anterior, para que una respuesta vieja no pise a la
  nueva. Las fechas `AAAA-MM-DD` se formatean sin pasar por `Date` (evita el corrimiento de un
  día por zona horaria) y `leido_en` (UTC) se muestra en la hora local.

## 7. Stack tecnológico

### Frontend (`frontend/`)

| Área | Tecnología | Rol y alcance | Ubicación principal |
|---|---|---|---|
| Base y build | React 19 · TypeScript 7 · Vite 8 | SPA modular con tipado estricto y empaquetado rápido | `frontend/vite.config.ts` |
| Ruteo y estado de filtros | React Router 8 | Carga perezosa (`lazy`) por sistema y estado de período/filtros sincronizado en la URL (`useSearchParams`) | `src/app/rutas.tsx`, `src/sistemas/campo/cosecha/` |
| UI, layout y tablas | Mantine 9 (`@mantine/core`, `@mantine/hooks`) + PostCSS | `AppShell`, controles, tarjetas KPI, tablas jerárquicas con barras de progreso inline (`Progress`) y tema único | `src/core/ui/tema.ts`, `src/core/layout/Shell.tsx`, `src/core/ui/TablaJerarquica.tsx` |
| Gráficos interactivos | Apache ECharts (`echarts/core`, licencia Apache 2.0) | Renderizado en Canvas para series largas (~300 días), `dataZoom`, combinados (barras + línea), tooltips ricos y drill-down interactivo; reemplaza `@mantine/charts` + `recharts` | `src/core/ui/` |
| Íconos y navegación dinámica | `lucide-react` | Íconos livianos con tree-shaking para menú lateral colapsable, migas de pan (`Breadcrumbs`), KPIs, filtros y tablas | `src/core/layout/`, `src/core/ui/` |
| Fechas y calendarios | `@mantine/dates` 9 + Day.js | Selectores de rango y localización en español (semana lunes a domingo) | `src/app/App.tsx`, `src/sistemas/campo/cosecha/SelectorPeriodo.tsx` |
| Datos y caché en cliente | `@tanstack/react-query` | Caché en memoria del navegador por período/filtros, datos previos visibles en transiciones y botón manual de **Actualizar** (100 % frontend) | `src/core/api/`, `src/sistemas/campo/cosecha/` |
| Linter, segmentación y tests | Oxlint + `verificar-segmentacion.mjs` + Vitest | Reglas de capas verificadas en CI y tests unitarios sobre lógica de filtros, pedidos, formatos, tablas y series | `frontend/scripts/verificar-segmentacion.mjs`, `frontend/vite.config.ts` |

### Backend (`backend/`)

| Área | Tecnología | Rol y alcance | Ubicación principal |
|---|---|---|---|
| API y validación | Python 3.12+ · FastAPI · Pydantic v2 · Uvicorn | Endpoints tipados, validación de parámetros y documentación OpenAPI | `backend/app/main.py`, `backend/pyproject.toml` |
| Autenticación y sesión | `google-auth` · `PyJWT` | Verificación de ID token de Google (`hd = fgftrapani.com`) y sesión propia en cookie `HttpOnly` | `backend/app/core/seguridad/` |
| Acceso a Fabric y caché | `mssql-python` · `azure-identity` · `tzdata` | Consultas SQL parametrizadas de solo lectura al Lakehouse con token Entra ID y caché en memoria (15 min) | `backend/app/core/datos/` |
| Linter, segmentación y tests | Ruff · `import-linter` · Pytest | Estilo, control automático de arquitectura por capas e independencia entre sistemas | `backend/pyproject.toml`, `backend/tests/` |

## 8. Decisiones de diseño

| Decisión | Por qué |
|---|---|
| FastAPI + Pydantic | Valida cada filtro que llega del usuario, documentación automática de la API, buenas librerías oficiales de Google y Azure. |
| Azure App Service (no Functions) | FastAPI corre tal cual, el caché en memoria sobrevive entre consultas y no hay arranques en frío. |
| Azure Static Web Apps para el frontend | CDN, HTTPS y entornos de vista previa por pull request. |
| `mssql-python` para leer Fabric | Driver oficial de Microsoft; recibe directamente la credencial de `azure-identity` y no requiere instalar el driver ODBC aparte (en Linux solo tres librerías de sistema, ver `backend/Dockerfile`). |
| SQL analytics endpoint (no GraphQL, DAX ni copia a otra base) | SQL estándar y parametrizable, solo lectura sobre el Lakehouse, sin secretos. El costo de capacidad se controla con caché (los datos cambian una vez por día). |
| Sin base de datos propia (por ahora) | La app solo lee Fabric. El mapeo grupo → sección va en un archivo versionado; los accesos se registran en Application Insights. |
| Menú definido por el backend | Una sola fuente de verdad y, con el login, ya filtrado por permisos. Ocultar en el frontend es solo comodidad: la autorización real se valida en cada endpoint. |
| Registros explícitos de sistemas | Se ve de un vistazo qué sistemas existen; sumar uno es una línea. |
| Mantine para UI, controles, calendarios y tablas | Licencia MIT. Resuelve portal, login, filtros, calendarios (`@mantine/dates`) y tablas jerárquicas reutilizando `<Table />` + `<Progress />` con ordenamiento liviano en TypeScript, sin sumar `@tanstack/react-table` mientras el volumen sea de decenas o pocos cientos de filas. El tema (`core/ui/tema.ts`) es la única fuente de colores. |
| Apache ECharts modular para gráficos (en reemplazo de `@mantine/charts` / Recharts) | Licencia Apache 2.0. Renderiza en Canvas sin trabarse con campañas completas (~300 puntos diarios) ni en celulares, incluye `dataZoom` nativo, gráficos combinados (barras diarias + media móvil 7d) y drill-down por clic. Se integra con un componente propio liviano en `core/ui/` usando `echarts/core` (tree-shaking, sin wrappers de terceros). |
| `@tanstack/react-query` para caché y refresco en cliente | Reemplaza el manejo manual de `useEffect` + `AbortController`, guarda en el navegador los períodos y filtros recién consultados (respuesta instantánea al volver), mantiene el dato previo visible al cambiar filtros y permite ofrecer el botón **Actualizar** junto a *Datos al HH:mm* sin modificar el backend. |
| `lucide-react` + Mantine para navegación interactiva e íconos | Íconos limpios y livianos (solo se empaquetan los importados) combinados con `NavLink`, `Breadcrumbs` y `Collapse` de Mantine para secciones colapsables, estados activos y navegación jerárquica `Etapa → Módulo → Lote`. |
| Vitest para tests de frontend | Reutiliza `frontend/vite.config.ts` y corre en milisegundos para cubrir validaciones de URL, armado de consultas, formateo de fechas/números y armado de series. |
| React Router con carga perezosa por sistema | El código de cada sistema se descarga solo cuando se usa: la app no se vuelve más pesada a medida que crece. |

## 9. Plan de evolución del frontend (`feature-frontedgraficos`)

> **Regla de alcance de esta rama:** se modifica **únicamente `frontend/`** (sin tocar `backend/`), avanzando en 4 etapas chicas y verificables según [`requisitos.md`](requisitos.md) (§7), respetando la segmentación de capas (`npm run lint`).

1. **Etapa 1 · Base técnica (Vitest + Lucide + TanStack Query)** — *Completada*
   - Configurar `vitest` en `frontend/` con los primeros tests unitarios sobre la lógica existente (`filtros.ts`, `pedido.ts`, `formato.ts`).
   - Integrar `@tanstack/react-query` en `core/` y migrar las consultas de Cosecha, manteniendo datos previos durante recargas y agregando el botón **"Actualizar"** con estado visual de actualización junto a *Datos al HH:mm*.
   - Instalar `lucide-react` y mejorar la navegación lateral en `core/layout/Shell.tsx`, incluyendo un acceso rápido visible en desarrollo hacia `/campo/cosecha` mientras el backend no lo publique en `/api/menu`.
2. **Etapa 2 · Motor de gráficos con Apache ECharts** — *Completada*
   - Reemplazar `@mantine/charts` y `recharts` por `echarts` modular (`echarts/core`) en `core/ui/`, integrado a la paleta y tipografía de `core/ui/tema.ts`.
   - Hacer interactivo el gráfico de Cosecha: drill-down con clic (`Etapa → Módulo → Lote`) con migas de pan (`Breadcrumbs`) y filtros sincronizados en la URL, tooltips ricos y descarga como imagen.
   - Dejar listo el componente base de series temporales con `dataZoom` y soporte combinado (barras + línea) para cuando esté disponible el endpoint de evolución diaria.
3. **Etapa 3 · Tabla jerárquica mejorada (reutilizando Mantine)** — *Completada*
   - Actualizar `core/ui/TablaJerarquica.tsx` con íconos de `lucide-react` para expansión/colapso e indicadores visuales.
   - Incorporar barras de progreso inline (`Progress` de Mantine) en la columna de participación `%`.
   - Agregar ordenamiento por columnas (nombre / kilos) respetando la jerarquía `Etapa → Módulo → Lote`.
4. **Etapa 4 · Pulido visual ejecutivo y mobile** — *Completada*
   - Mejorar la jerarquía visual de tarjetas KPI, representar filtros activos como chips removibles y pulir estados de carga, vacío y error.
   - Verificación completa en escritorio y celular, controles de segmentación (`npm run lint`), suite de tests (`vitest`) y build de producción (`npm run build`).

## 10. Pendiente general (próximos pasos del proyecto)

1. Declarar la sección `campo.cosecha` en el menú (backend): la pantalla ya existe en
   `/campo/cosecha`. Después: evolución dentro del período (mes a mes, día a día).
2. Permisos por grupos de Google Workspace (Directory API), menú filtrado y auditoría de accesos.
3. Despliegue en Azure (Key Vault, App Service, Static Web Apps; ambientes dev y prod). Para
   Fabric: compartir solo el Lakehouse oro con la identidad administrada (lectura por SQL) y
   habilitar en el tenant el uso de las API de Fabric por identidades administradas.
