# Funcionalidades y API

Rutas cotejadas con el OpenAPI generado por FastAPI, el esquema que publica `/docs`. Los contratos están en [`api-types.ts`](api-types.ts) y [`param-types.ts`](param-types.ts). Las decisiones de interfaz enlazan a las specs de cada funcionalidad.

## 1. Filtro de fechas

### Qué hace

Filtra los datos del dashboard y comparte el mismo rango con alertas y comparativa. Fechas inclusivas. Ambos límites vacíos significan todo el rango disponible. Ver [`date-range-filter.md`](date-range-filter.md) y [`components.md`](components.md).

### Endpoints

| Método y ruta | Petición | Respuesta |
|---|---|---|
| `GET /api/metrics/facets` | Sin parámetros | `FacetsResponse` |
| `GET /api/metrics` | `DateRangeFilter` | `FinancialMovement[]` |

### Tipos

- Facets: respuesta `FacetsResponse` de `api-types.ts`.
- Movimientos: respuesta `FinancialMovement[]` de `frontend/src/lib/financial-types.ts`.
- Rango enviado: `DateRangeFilter` de `param-types.ts`. Se omiten límites vacíos.

### Parámetros

| Parámetro | Tipo TypeScript | Valores válidos y restricciones | Uso |
|---|---|---|---|
| `start_date` | `DateRangeFilter["start_date"]` | Opcional o `null`; fecha válida `YYYY-MM-DD`. Incluye ese día. | Filtro de inicio. |
| `end_date` | `DateRangeFilter["end_date"]` | Opcional o `null`; fecha válida `YYYY-MM-DD`. Incluye ese día. | Filtro de fin. |
| `category` | `Category \| null` | Opcional o `null`; `suppliers`, `sales`, `operational`, `administrative`, `others`. | La ruta lo admite; esta funcionalidad no lo envía. |
| `operation_type` | `OperationType \| null` | Opcional o `null`; `income` o `outcome`. | La ruta lo admite; esta funcionalidad no lo envía. |

`Category` y `OperationType` son los alias de `api-types.ts`. `/api/metrics/facets` no recibe parámetros; entrega `min_date` y `max_date` como fechas `YYYY-MM-DD`.

### Casos límite

| Caso | Qué ve el usuario |
|---|---|
| Inicio y fin vacíos | El dashboard muestra todos los datos disponibles. |
| Solo se define un límite | Ve datos desde o hasta esa fecha, inclusive. |
| Inicio posterior al fin, fecha inválida o fuera de facets | Ve un error junto al campo; no se envía la consulta. |
| Falla facets | Ve un aviso no bloqueante; el filtro sigue disponible sin límites del servidor. |

## 2. Alertas

### Qué hace

Calcula anomalías con la media móvil de los tres meses previos, usando `/summary`. No llama a `/api/metrics/alerts`: su `baseline_average` es acumulativo, no una media móvil. Ver [`anomaly-alerts.md`](anomaly-alerts.md) y [`components.md`](components.md).

### Endpoints

| Método y ruta | Petición | Respuesta |
|---|---|---|
| `GET /api/metrics/summary` | `DateRangeFilter` y `group_by: "month"` | `SummaryResponse` |

La consulta amplía `start_date` hasta el primer día del mes situado tres meses antes del inicio visible. Mantiene el fin elegido. La tabla solo muestra el rango visible.

### Tipos

- Petición: `DateRangeFilter` y `group_by: "month"`; el endpoint también acepta los filtros indicados abajo.
- Respuesta: `SummaryResponse` de `api-types.ts`.
- `AlertsParams`, `AlertEntry` y `AlertsResponse` describen `/api/metrics/alerts`; no se usan para cargar ni calcular esta tabla.
- El umbral es local: no se envía en la petición.

### Parámetros

| Parámetro | Tipo TypeScript | Valores válidos y restricciones | Uso |
|---|---|---|---|
| `group_by` | `GroupBy` | Opcional; `day`, `week` o `month`. Default API: `month`. | Esta funcionalidad fija `month`. |
| `start_date` | `DateRangeFilter["start_date"]` | Opcional o `null`; fecha `YYYY-MM-DD`, inclusiva. | Inicio extendido para el historial previo. |
| `end_date` | `DateRangeFilter["end_date"]` | Opcional o `null`; fecha `YYYY-MM-DD`, inclusiva. | Fin seleccionado, si existe. |
| `category` | `Category \| null` | Opcional o `null`; una de las cinco categorías. | No se envía. |
| `operation_type` | `OperationType \| null` | Opcional o `null`; `income` o `outcome`. | No se envía; se usan los `outcome` del resumen. |
| `business_type` | `BusinessType \| null` | Opcional o `null`; `B2B` o `B2C`. | No se envía. |
| `threshold` | `AlertsParams["threshold"]` | Solo UI: de `0.01` a `1.0`, inclusive; default `0.3`. El endpoint `/alerts` acepta desde `0`, sin máximo. | Se aplica localmente; alerta si el aumento supera el umbral. |

`GroupBy`, `Category`, `OperationType` y `BusinessType` se importan desde `api-types.ts`. El contrato actual de `/summary` no tiene un tipo de parámetros dedicado en `param-types.ts`.

### Casos límite

| Caso | Qué ve el usuario |
|---|---|
| Menos de tres meses previos o promedio previo igual a cero | No se muestra alerta para ese período. |
| Faltan meses en el resumen | La interfaz completa esos meses con outcome cero antes de calcular la media. |
| No hay períodos que superen el umbral | Ve el estado “sin alertas”. |
| Falla `/summary` o facets | Ve un error recuperable y una acción para reintentar; no se muestra una lista vacía como si fuera éxito. |

## 3. Comparativa B2B vs B2C

### Qué hace

Compara ingresos por segmento. Muestra hasta cinco categorías por segmento y un gráfico con el total de cada uno. Para calcular cada total suma todas las categorías recibidas antes de limitar las filas visibles. Ver [`b2b-b2c-comparison.md`](b2b-b2c-comparison.md) y [`components.md`](components.md).

### Endpoints

| Método y ruta | Petición | Respuesta |
|---|---|---|
| `GET /api/metrics/facets` | Sin parámetros | `FacetsResponse` |
| `GET /api/metrics/categories/top` | Dos consultas con `TopCategoriesParams`: una por `B2B` y otra por `B2C` | `TopCategoriesResponse` por consulta |

### Tipos

- Facets: respuesta `FacetsResponse` de `api-types.ts`; sus categorías son globales, no separadas por segmento.
- Categorías: petición `TopCategoriesParams` y respuesta `TopCategoriesResponse`, ambos de los tipos definidos para esta funcionalidad.
- Cada elemento de respuesta usa `CategoryEntry`.

### Parámetros

| Parámetro | Tipo TypeScript | Valores válidos y restricciones | Uso |
|---|---|---|---|
| `operation_type` | `TopCategoriesParams["operation_type"]` | Opcional; `income` o `outcome`. Default API: `outcome`. | Se fija `income`. |
| `limit` | `TopCategoriesParams["limit"]` | Entero de 1 a 20, inclusive. Default API: `5`. | Se solicita `20`; se muestran hasta cinco filas. |
| `start_date` | `DateRangeFilter["start_date"]` | Opcional o `null`; fecha `YYYY-MM-DD`, inclusiva. | Se envía si está definido. |
| `end_date` | `DateRangeFilter["end_date"]` | Opcional o `null`; fecha `YYYY-MM-DD`, inclusiva. | Se envía si está definido. |
| `business_type` | `TopCategoriesParams["business_type"]` | Opcional o `null`; `B2B` o `B2C`. | Se fija a un segmento distinto en cada consulta. |

### Casos límite

| Caso | Qué ve el usuario |
|---|---|
| Un segmento no tiene resultados | Ve total cero, lista vacía y valor cero en el gráfico. |
| Falla la consulta de un segmento | Ve el error y reintento de ese segmento; el gráfico indica que la comparación está incompleta y no presenta un total parcial como completo. |
| El rango de fechas cambia | Se repiten las dos consultas con el mismo rango y sus resultados reemplazan los anteriores. |
| La respuesta contiene más de cinco categorías | Ve las cinco de mayor monto; el total incluye todas las categorías recibidas, hasta el máximo API de veinte. |
