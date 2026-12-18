# Requisitos — Centro de Reportería TCP

> **Estado de las definiciones** (actualizado al 17/12/2026)
>
> | Tema (sección 7) | Definición |
> |---|---|
> | Backend | Python + FastAPI + Pydantic |
> | Hosting | Backend en Azure App Service; frontend en Azure Static Web Apps |
> | Conexión a Fabric | Identidad administrada del App Service (en local, cuenta propia). Conexión verificada con `LH_JabasPorDia` |
> | Google Workspace | Dominio `fgftrapani.com`. Grupo inicial: Campo → reportes de campo. Resto de grupos a definir |
> | Administración | Luis (gerente de sistemas): Google Workspace y Azure |
> | Componentes de UI y frontend | Mantine (MIT) para portal, login, controles, tablas y calendarios; Apache ECharts (Apache 2.0) para gráficos interactivos; `lucide-react` para íconos; `@tanstack/react-query` para caché en cliente; Vitest para tests |
> | Campaña | De febrero a fines de diciembre |
>
> Las tablas de oro de la sección 4 son **provisionales**: hoy el Lakehouse `LH_JabasPorDia`
> solo tiene `esquemas_jabasDiarias.gold_agritracer_produccion` (fecha, lote, módulo, total
> de kilos). El resto se irá construyendo.

---

## 1. Contexto

- Los datos de los sistemas de la empresa se procesan en Microsoft Fabric con arquitectura
  medallón (bronce, plata, oro).
- El primer sistema integrado es Agritracer (software de campo de la empresa Yawi): datos de
  cosecha de un único fundo.
- La app web solo lee la capa oro. Toda la limpieza y la lógica de negocio viven en Fabric.
- Herramientas disponibles en la empresa: Microsoft Fabric, Azure, Microsoft 365, Google
  Workspace y un hosting con cPanel.

## 2. Arquitectura acordada

```
Usuarios (directorio, gerentes)
   │
Frontend web propio (React, gráficos propios)
   │  login con Google, solo cuentas del dominio de la empresa
Backend API liviano (Azure App Service o Azure Functions)
   │  valida el token de Google
   │  consulta los grupos de Google Workspace del usuario y aplica permisos
   │  ejecuta consultas SQL parametrizadas sobre la capa oro
   │  credenciales en Azure Key Vault
Microsoft Fabric · SQL analytics endpoint del Lakehouse (solo lectura)
   │
Tablas de oro (se recalculan una vez por día, de madrugada)
```

## 3. Decisiones ya tomadas (no cambiarlas sin consultar)

- App propia, no Power BI como portal. Power BI Embedded queda como opción a futuro para
  análisis en detalle.
- Login con Google, restringido al dominio de la empresa (validar el claim `hd` del ID token
  en el backend, no solo en el frontend).
- Permisos por grupos de Google Workspace. El backend consulta los grupos del usuario con la
  Directory API (Admin SDK), usando una cuenta de servicio con delegación de dominio y scopes
  de solo lectura. La tabla "qué grupo ve qué sección" la mantiene la app.
- El backend no va en el cPanel. Va en Azure App Service o Azure Functions. El cPanel puede
  quedar para el dominio o una página de entrada.
- El navegador nunca accede a los datos. El backend es la única barrera de autorización: lee
  Fabric con una sola identidad (service principal o identidad administrada) y filtra cada
  consulta del lado del servidor según los permisos del usuario.
- Secretos en Azure Key Vault, nunca en el código ni en el repositorio.
- Consultas siempre parametrizadas. Los filtros del usuario (fechas, módulo, lote, etc.) nunca
  se concatenan en el SQL.
- Reparto de la lógica: si una cuenta es igual para todos los usuarios, va en Fabric (tablas
  de oro). Si depende de lo que elige el usuario (período, filtros), va en la consulta del
  backend. El backend solo filtra, suma y divide sobre oro; no define qué significa cada KPI.
- Ambientes separados de desarrollo y producción.

## 4. Datos disponibles (capa oro)

Las tablas de oro todavía se están construyendo. Los nombres de tablas y columnas son
provisionales: dejarlos configurables en un solo lugar del backend.

### Tabla diaria — `oro_agritracer_cosecha_diaria`

Grano: una fila por fecha + módulo + lote + variedad.

| Columna | Tipo |
|---|---|
| fecha | date |
| anio | int |
| mes | int |
| modulo | texto |
| lote | texto |
| cultivo | texto |
| variedad | texto |
| kilos | double (suma del día) |
| jabas | int (suma del día) |
| cosechadores | int (trabajadores distintos de ese lote ese día) |
| _fecha_proceso | timestamp |

### Tabla por trabajador — `oro_agritracer_cosecha_trabajador`

Grano: una fila por fecha + trabajador.

| Columna | Tipo |
|---|---|
| fecha | date |
| codigo_trabajador | texto |
| nombre_trabajador | texto |
| supervisor | texto |
| kilos | double |
| jabas | int |
| _fecha_proceso | timestamp |

### Reglas para consultar estas tablas

- Kilos y jabas se suman sobre cualquier período o filtro.
- Los cocientes se calculan después de sumar: kilos por jaba = `SUM(kilos) / SUM(jabas)`,
  nunca el promedio de cocientes por fila. Proteger divisiones por cero.
- `cosechadores` no se suma entre lotes (un trabajador puede estar en dos lotes el mismo día).
  Todo lo que cuenta personas (dotación, productividad) se calcula desde la tabla por trabajador.
- Productividad = kilos ÷ jornadas, donde una jornada es un trabajador en un día (filas de la
  tabla por trabajador).
- Un solo día es un período con fecha de inicio igual a fecha de fin: usar siempre
  `BETWEEN ? AND ?`.

## 5. Alcance del MVP: tablero de cosecha

Filtros comunes: período (desde / hasta), módulo, lote, variedad.

**Bloque 1 · Resumen del período** (tarjetas), con variación contra el período anterior de
igual duración:

- Kilos cosechados
- Jabas cosechadas
- Kilos por jaba
- Cosechadores promedio por día
- Productividad (kilos por jornada)

**Bloque 2 · Ritmo de cosecha**

- Kilos por día (barras) con promedio de 7 días (línea)
- Acumulado de la campaña (línea)

**Bloque 3 · Dónde se cosechó**

- Kilos por módulo, con apertura a sus lotes
- Kilos por variedad y porcentaje del total (mix de variedades)
- Kilos por jaba por lote

**Bloque 4 · Gente** (sección que probablemente tenga permisos más restringidos)

- Por supervisor: cosechadores, jornadas, kilos y productividad
- Por cosechador: kilos, jabas, días trabajados y productividad, ordenado de mayor a menor

**Fuera del MVP, pero con la arquitectura preparada:**

- Más sistemas y secciones (empaque y fábrica, escaneo de fruta).
- KPIs que dependen de datos que todavía no existen: avance de cosecha (requiere estimación
  por lote), costo por kilo (requiere tarifa por jaba), kilos por hectárea (requiere hectáreas
  por lote).
- Detalle registro por registro de un día (vendría de la capa plata).

## 6. Requisitos no funcionales

- Respuesta rápida: los datos cambian una vez por día, así que conviene cachear resultados en
  el backend (invalidar cuando cambia `_fecha_proceso`).
- Mostrar en la interfaz la fecha de actualización de los datos.
- Registro de accesos (quién consultó qué), sin guardar datos sensibles en los logs.
- Interfaz en español, pensada para usuarios no técnicos, usable también desde el celular.
- Código organizado para sumar secciones nuevas sin reescribir lo existente.

## 7. Forma de trabajo

- Primero el plan por etapas; después código.
- Antes de escribir código se acuerda qué se desarrolla y su alcance, y se espera el OK.
- Etapas chicas y verificables, con instrucciones para probar cada una.
- Explicar las decisiones de diseño y de seguridad a medida que se avanza.
