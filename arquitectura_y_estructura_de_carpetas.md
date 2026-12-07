# Especificación de Arquitectura: Plataforma de Reportería Unificada (Monolito Modular)

## 1. Visión General de la Arquitectura

Esta plataforma consolida múltiples sistemas de reportería independientes en una **arquitectura de Monolito Modular** alojada en Microsoft Azure. La solución utiliza un modelo de **Shell (Portal Central)** para gestionar la autenticación, navegación y diseño unificado, mientras que cada sistema de negocio vive como un módulo autónomo e independiente dentro del mismo proyecto.

### Stack Tecnológico Principal

* **Frontend:** React + TypeScript + Vite (Single Page Application - SPA)
* **Backend:** Python + FastAPI + Pydantic + SQLAlchemy / Tortoise ORM
* **Servidor ASGI:** Uvicorn / Gunicorn
* **Infraestructura en Azure:**
  * **Frontend Hosting:** Azure Static Web Apps (CDN global + HTTPS automático)
  * **Backend Hosting:** Azure App Service (Entorno Linux)
  * **Base de Datos Principal / Relacional:** Azure Database for PostgreSQL (Flexible Server)
  * **Caché y Rendimiento (Opcional):** Azure Cache for Redis

---

## 2. Diagrama de Arquitectura de Infraestructura

```text
[ Cliente Web / Navegador ]
            │
            ├─────────────────────────────────────────┐
            │ Peticiones Estáticas (HTML, JS, CSS)   │ Peticiones API (HTTPS / JSON)
            ▼                                         ▼
┌─────────────────────────┐               ┌─────────────────────────┐
│ Azure Static Web Apps   │               │ Azure App Service       │
│ (Frontend React + TS)   │               │ (Backend FastAPI/Linux) │
└─────────────────────────┘               └────────────┬────────────┘
                                                       │
                                        ┌──────────────┴──────────────┐
                                        ▼                             ▼
                            ┌───────────────────────┐     ┌───────────────────────┐
                            │ Azure PostgreSQL      │     │ Bases de Datos        │
                            │ (Base de Datos Core)  │     │ Legacy / Existentes   │
                            └───────────────────────┘     └───────────────────────┘
```

---

## 3. Estructura de Carpetas del Proyecto (Monorepo)

```text
plataforma-reporteria/
├── .github/
│   └── workflows/                       # Automatización CI/CD con GitHub Actions
│       ├── deploy-backend.yml
│       └── deploy-frontend.yml
├── docs/                                # Documentación del proyecto y esquemas de arquitectura
│   └── ARCHITECTURE.md
│
├── backend/                             # API Backend en Python + FastAPI
│   ├── app/
│   │   ├── core/                        # Módulos transversales compartidos (Infrastructure Core)
│   │   │   ├── security/                # Autenticación JWT, hashing, roles
│   │   │   ├── database/                # Gestor de sesiones de BD, soporte multi-base de datos
│   │   │   ├── config.py                # Variables de entorno (Pydantic BaseSettings)
│   │   │   └── base_models.py           # Modelos base compartidos
│   │   │
│   │   ├── sistemas/                    # MÓDULOS INDEPENDIENTES (Domain-Driven Modules)
│   │   │   │
│   │   │   ├── sistema_ventas/          # Módulo 1: Sistema de Ventas y Análisis Comercial
│   │   │   │   ├── api/                 # Endpoints específicos (/api/v1/ventas/...)
│   │   │   │   ├── services/            # Lógica de negocio pesada y procesamiento de reportes
│   │   │   │   ├── models/              # Modelos ORM (tablas de BD para Ventas)
│   │   │   │   └── schemas/             # Validadores Pydantic (Entrada/Salida)
│   │   │   │
│   │   │   ├── sistema_inventario/      # Módulo 2: Sistema de Logística y Stock
│   │   │   │   ├── api/
│   │   │   │   ├── services/
│   │   │   │   ├── models/
│   │   │   │   └── schemas/
│   │   │   │
│   │   │   └── sistema_finanzas/        # Módulo 3: Sistema Contable y Flujo de Caja
│   │   │       ├── api/
│   │   │       ├── services/
│   │   │       ├── models/
│   │   │       └── schemas/
│   │   │
│   │   ├── api_v1_router.py             # Agregador principal de routers de cada sistema
│   │   └── main.py                      # Punto de entrada de FastAPI, CORS y middlewares
│   │
│   ├── tests/                           # Pruebas unitarias e integración (Pytest)
│   ├── Dockerfile                       # Definición de contenedor para desarrollo y producción
│   ├── requirements.txt                 # Dependencias de Python
│   └── .env.example                     # Plantilla de variables de entorno del backend
│
└── frontend/                            # Cliente Web en React + TypeScript
    ├── src/
    │   ├── core/                        # PORTAL CENTRAL (Shell Platform)
    │   │   ├── components/              # Layout principal, Navbar, Sidebar dinámico
    │   │   ├── auth/                    # Contexto de autenticación, manejo de Tokens, Guards
    │   │   ├── services/                # Cliente Axios/Fetch centralizado con interceptores
    │   │   └── theme/                   # Estilos globales y tokens de diseño UI
    │   │
    │   ├── sistemas/                    # SISTEMAS COMPLEJOS DE REPORTERÍA
    │   │   │
    │   │   ├── ventas/                  # Sistema de Ventas
    │   │   │   ├── components/          # Tablas, gráficos y filtros específicos de ventas
    │   │   │   ├── pages/               # Vistas (DashboardVentas, ReporteMensual, etc.)
    │   │   │   ├── services/            # Peticiones API exclusivas de ventas
    │   │   │   ├── routes.tsx           # Configuración de sub-rutas del módulo
    │   │   │   └── types/               # Interfaces y tipos en TypeScript
    │   │   │
    │   │   ├── inventario/              # Sistema de Inventario
    │   │   │   ├── components/
    │   │   │   ├── pages/
    │   │   │   ├── routes.tsx
    │   │   │   └── types/
    │   │   │
    │   │   └── finanzas/                # Sistema de Finanzas
    │   │       ├── components/
    │   │       ├── pages/
    │   │       ├── routes.tsx
    │   │       └── types/
    │   │
    │   ├── routes/                      # Enrutador principal (React Router DOM)
    │   ├── App.tsx                      # Componente raíz
    │   └── main.tsx                     # Punto de montaje en el DOM
    │
    ├── Dockerfile                       # Contenedor para servidor web de producción (Nginx)
    ├── package.json
    ├── tsconfig.json                    # Configuración de TypeScript
    └── vite.config.ts                   # Configuración del bundler Vite
```

---

## 4. Principios de Diseño para la Escalabilidad

### 4.1. Desacoplamiento Estricto entre Sistemas
1. **Regla de Aislamiento:** Los módulos ubicados dentro de `backend/app/sistemas/` y `frontend/src/sistemas/` no deben importar componentes o lógicas internas de otros sistemas.
2. **Comunicación:** En caso de requerir intercambio de información entre sistemas, este debe realizarse mediante **servicios centralizados en `core/`** o directamente a nivel de base de datos/contrato API.

### 4.2. Carga Perezosa en Frontend (*Code Splitting*)
Para asegurar que la aplicación mantenga tiempos de carga óptimos a medida que crezca en número de módulos, se debe utilizar la carga asíncrona de React para cada sistema:

```tsx
// Ejemplo en frontend/src/routes/AppRoutes.tsx
import { lazy, Suspense } from 'react';

const VentasModule = lazy(() => import('../sistemas/ventas/routes'));
const InventarioModule = lazy(() => import('../sistemas/inventario/routes'));

export const AppRoutes = () => (
  <Suspense fallback={<div>Cargando sistema...</div>}>
    <Routes>
      <Route path="/ventas/*" element={<VentasModule />} />
      <Route path="/inventario/*" element={<InventarioModule />} />
    </Routes>
  </Suspense>
);
```

### 4.3. Servidor de Arranque en Azure App Service
Para desplegar la aplicación en Azure App Service sobre entorno Linux, el comando de inicio (*Startup Command*) debe invocar al servidor ASGI **Uvicorn** optimizando el número de *workers*:

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

---

## 5. Estrategia de Crecimiento
* **Monolito Modular Actual:** Toda la solución se desarrolla, prueba y despliega de forma unificada, reduciendo los costos de infraestructura y simplificando el mantenimiento.
* **Transición a Microservicios (Opcional a futuro):** Si un sistema (ej. *Ventas*) incrementa drásticamente sus requerimientos de cómputo o equipo de desarrollo, su carpeta (`sistemas/sistema_ventas`) puede ser extraída fácilmente para convertirse en un microservicio independiente en Azure Container Apps o Kubernetes.