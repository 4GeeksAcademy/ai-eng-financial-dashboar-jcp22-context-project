# Especificación: Tabla de alertas de anomalías

## Objetivo

Mostrar bajo los gráficos una tabla de anomalías de gastos. Para cada periodo debe presentar:

- Periodo.
- Outcome del periodo.
- Media móvil de los tres periodos anteriores.
- Incremento porcentual respecto a esa media.

El umbral configurable representa el incremento mínimo de un periodo respecto a su base histórica. Debe aceptar valores decimales entre `0.01` y `1.0`, ambos inclusivos, y debe iniciar en `0.3` (`30%`).

## Estado de verificación de API

- ❓ No fue posible volver a consultar `/docs` ni `/openapi.json`: `localhost:8000` rechazó la conexión en esta revisión. Las etiquetas ✅ se apoyan en la evidencia histórica de `api-evidence.md` y el código disponible.
- ✅ El código de `GET /api/metrics/summary` acepta `group_by`, `start_date`, `end_date`, `category`, `operation_type` y `business_type`; la respuesta contiene `period`, `income`, `outcome` y `net`.
- ✅ El resumen agrupa por mes y aplica las fechas a los movimientos antes de agregarlos.
- ❌ El resumen solo devuelve periodos que tienen movimientos; no crea buckets de meses vacíos. La interfaz debe completar los meses ausentes con `outcome = 0`.
- ❌ `GET /api/metrics/alerts` calcula una media acumulativa de todos los periodos anteriores del resumen filtrado, no la media móvil requerida de tres periodos.
- ❌ `/api/metrics/alerts` no es fuente de datos para esta funcionalidad y no debe llamarse.
- ❓ El código actual de alertas requiere una base mayor que cero para calcular `increase_ratio`; el comportamiento PM para base cero queda fijado abajo como regla de interfaz/cálculo local.
- ❌ El frontend actual no tiene tabla ni consumo de `/api/metrics/summary`.

## Desajustes PM vs API

| Hallazgo | PM | API actual | Resolución propuesta |
|---|---|---|---|
| Baseline | Media móvil de los 3 periodos anteriores. | ❌ `/api/metrics/alerts` usa media acumulativa. | Calcularla en frontend a partir de `/api/metrics/summary`; no llamar a `/api/metrics/alerts`. |
| Umbral | Rango PM `0.01` a `1.0`, default `0.3`. | ✅ `/api/metrics/summary` no recibe umbral. | Validar localmente; no enviar el umbral a la API. |
| Fechas | La tabla muestra solo el rango seleccionado, pero el baseline puede usar historial anterior. | ✅ `/api/metrics/summary` acepta fechas opcionales. ❌ Si se pasa el inicio visible sin ampliar lookback, los antecedentes quedan fuera de la respuesta. | Extender el inicio de consulta lo necesario; filtrar las filas visibles al rango original. |
| Mes sin datos | Debe contar como outcome `0`. | ❌ `/api/metrics/summary` omite meses vacíos. | Completar los buckets mensuales ausentes con cero en frontend antes de calcular. |
| Formato de incremento | Mostrar porcentaje visible. | ✅ El summary devuelve los importes, no `increase_ratio`. | Calcular ratio local y formatearlo como porcentaje. |

## Contrato de datos de API

### Contrato actual de `/api/metrics/alerts` — solo para documentar el desajuste

❌ No llamar a este endpoint para la tabla: su baseline acumulativo no cumple el requisito de tres periodos.

```typescript
interface MetricsAlert {
  period: string;
  outcome_total: number;
  baseline_average: number;
  increase_ratio: number;
}

type MetricsAlertsResponse = MetricsAlert[];
```

Valores observados:

```json
{
  "period": "2026-03",
  "outcome_total": 51381.46,
  "baseline_average": 35871.55,
  "increase_ratio": 0.4324
}
```

### Respuesta de `/api/metrics/summary`

✅ Según el código y la evidencia histórica; ❓ el OpenAPI vivo no pudo verificarse en esta revisión.

```typescript
interface MetricsSummaryItem {
  period: string;
  income: number;
  outcome: number;
  net: number;
}

type MetricsSummaryResponse = MetricsSummaryItem[];
```

## Tipos TypeScript propuestos

Agregar a `frontend/src/lib/financial-types.ts`:

```typescript
export type AnomalyGroupBy = "day" | "week" | "month";

export interface MetricsAlert {
  period: string;
  outcome_total: number;
  baseline_average: number;
  increase_ratio: number;
}

export interface MetricsSummaryItem {
  period: string;
  income: number;
  outcome: number;
  net: number;
}

export interface AnomalyTableRow {
  period: string;
  outcome: number;
  movingAverage: number;
  increasePercent: number;
}

export interface AnomalyAlertsState {
  threshold: number;
  rows: AnomalyTableRow[];
  loading: boolean;
  error: string | null;
  thresholdError: string | null;
}
```

## Tipos auxiliares

```typescript
interface DateRangeValue {
  startDate: string;
  endDate: string;
}
```

Este tipo debe reutilizarse con la Funcionalidad 1. La tabla no debe definir un rango propio.

## Estrategia de cálculo

❌ `/api/metrics/alerts` no cumple el requisito PM: calcula la media de todos los periodos previos presentes en el resumen. No llamarlo. Calcular la tabla únicamente con `/api/metrics/summary`.

1. Solicitar `/api/metrics/summary?group_by=month` usando el rango visible.
2. Si hay fecha inicial, ampliar `start_date` de la consulta al primer día del mes situado tres meses antes del mes inicial visible. Ejemplo: para mostrar desde `2026-01-15`, consultar desde `2025-10-01`. Si no hay fecha inicial, omitir `start_date`. Mantener el final seleccionado si existe.
3. Ordenar los resultados por `period` y completar con `outcome = 0` los meses sin movimientos dentro del rango de datos disponible (`facets.min_date` a `facets.max_date`). No crear antecedentes anteriores al inicio real de los datos.
4. Para cada mes del rango visible que tenga tres meses calendario anteriores:
   - Tomar los `outcome` de los tres meses inmediatamente anteriores, incluyendo ceros insertados.
   - Calcular `movingAverage = sum(lastThreeOutcomes) / 3`.
   - Si `movingAverage === 0`, no calcular porcentaje ni crear alerta.
   - En otro caso, calcular `increaseRatio = (outcome - movingAverage) / movingAverage`.
   - Añadir la fila solo si `increaseRatio > threshold`.
5. No evaluar periodos con menos de tres meses anteriores. No mostrar en la tabla las filas de los meses de lookback anteriores al rango visible.

El filtro es aplicado por `/summary` a nivel de movimiento; la consulta extendida proporciona el historial previo. La interfaz limita la tabla al rango seleccionado original, no al rango extendido.

Ejemplo:

```text
Tres outcomes previos: [103378.98, 99747.17, 24863.08]
Media móvil: (103378.98 + 99747.17 + 24863.08) / 3
Outcome actual: 88076.90
Incremento: ((88076.90 - media) / media) * 100
```

## Query propuesta

```text
GET /api/metrics/summary
  ?group_by=month
  &start_date=<inicio extendido para el lookback, si hay fecha inicial visible>
  &end_date=<YYYY-MM-DD>
```

✅ `/api/metrics/summary` acepta fechas opcionales según el código y la evidencia histórica. Enviar `end_date` solo si el usuario eligió una. `threshold` es local y nunca se envía a la API. ❓ No se verificó el OpenAPI vivo en esta revisión.

## Componente propuesto

### `AnomalyAlertsTable`

Responsabilidad:

- Mostrar el título y una descripción breve.
- Incluir un control numérico para el umbral.
- Mostrar el umbral como porcentaje junto al control.
- Renderizar la tabla bajo los gráficos.
- Mostrar carga, vacío y error.

Props propuestas:

```typescript
interface AnomalyAlertsTableProps {
  rows: AnomalyTableRow[];
  threshold: number;
  loading?: boolean;
  error?: string | null;
  onThresholdChange: (threshold: number) => void;
}
```

Ubicación propuesta:

```text
frontend/src/components/dashboard/anomaly-alerts-table.tsx
```

Columnas visibles:

| Columna | Valor |
|---|---|
| Periodo | `row.period` |
| Outcome | `row.outcome` formateado como USD |
| Media móvil 3 periodos | `row.movingAverage` formateado como USD |
| Incremento | `row.increasePercent` formateado con `%` |

Usar `Card`, `CardHeader`, `CardTitle`, `CardDescription` y `CardContent` existentes. Reutilizar `Skeleton` para carga y los colores de borde/destructivo existentes para errores.

## Control de umbral

- Tipo visual: input numérico o slider numérico.
- Valor inicial: `0.3`.
- Rangos permitidos: `0.01` a `1.0`.
- Incremento sugerido: `0.01`.
- Mostrar el valor como porcentaje: `30%`, `50%`, `100%`.
- Si el usuario escribe `0`, `1.1`, texto vacío o un formato inválido, mostrar validación y no recalcular.
- Al corregir el valor, recalcular la tabla localmente.

## Estados

### Carga

- Mostrar filas skeleton o una tabla con estado de carga.
- Mantener visible el último umbral válido.
- Mostrar el estado de carga de summary.

### Datos disponibles

- Renderizar una fila por anomalía que supere estrictamente el umbral.
- Ordenar por `period` ascendente.
- Formatear currency sin decimales o con el patrón existente de `formatCurrency`.
- Redondear porcentajes a dos decimales en la interfaz.

### Sin anomalías

Mostrar un mensaje explícito:

```text
No se encontraron anomalías para el umbral seleccionado.
```

El mensaje debe seguir visible aun si existen periodos válidos pero ninguna supera el umbral.

### Error

- Si falla `/api/metrics/summary`, mostrar error y no mostrar filas calculadas antiguas como datos actuales.
- No ocultar silenciosamente los errores.

## Casos límite

| Caso | Comportamiento esperado |
|---|---|
| Menos de 3 periodos previos | El periodo no tiene fila hasta existir tres antecedentes. |
| Mes sin movimientos | Insertar un periodo con `outcome = 0` antes de calcular la ventana. |
| Moving average igual a `0` | No calcular porcentaje ni marcar anomalía. |
| Umbral `0.01` | Permitido. |
| Umbral `1.0` | Permitido y equivale a `100%`. |
| Umbral vacío | Estado inválido; conservar el último umbral válido. |
| Umbral menor a `0.01` | Mostrar error y no recalcular. |
| Umbral mayor a `1.0` | Mostrar error y no recalcular. |
| Fechas vacías | Omitir ambas fechas y calcular sobre todos los periodos disponibles. |
| Solo fecha inicial | Enviar a summary un `start_date` extendido para obtener tres meses previos; mostrar la tabla desde la fecha inicial elegida. |
| Solo fecha final | Omitir `start_date`, enviar `end_date` y mostrar la tabla hasta esa fecha. |
| Inicio posterior a fin | Bloquear en interfaz; no llamar a summary. No asumir que el backend devuelve 422. |
| Resultado summary vacío | Mostrar estado vacío y mensaje de no anomalías solo si no hay error. |
| Cambios rápidos del umbral | Evitar recalculos obsoletos o carreras de estado. |
| API devuelve error HTTP | Mostrar error de summary; ❓ no se pudo verificar en vivo el contrato HTTP actual. No depender de 422 para rangos invertidos. |
| Periodos desordenados | Ordenar por `period` antes de calcular la media móvil. |
| Periodo visible con menos de tres meses anteriores | No evaluarlo ni mostrarlo como anomalía. |

## Criterios de aceptación

1. La tabla aparece debajo de ambos gráficos del dashboard.
2. La tabla contiene exactamente las columnas: periodo, outcome, media móvil de tres periodos y incremento porcentual.
3. El umbral inicial es `0.3`.
4. Solo se permiten umbrales de `0.01` a `1.0`.
5. Fuera de rango se muestra validación y no se recalcula ni se envía el valor.
6. El frontend calcula la media móvil con los tres periodos inmediatamente anteriores.
7. La tabla excluye periodos con menos de tres antecedentes.
8. El incremento es `(outcome - mediaAnterior) / mediaAnterior * 100`.
9. Solo se incluye una fila si el incremento decimal supera estrictamente el umbral.
10. Cuando no existen anomalías se muestra el mensaje explícito definido.
11. Las fechas compartidas se envían solo a `/api/metrics/summary`; un inicio visible se amplía para incluir tres meses de historial.
12. Si no hay fecha final, se omite `end_date`; si no hay fecha inicial, se omite `start_date`.
13. Si el rango es inválido, no se llama a summary; no se presupone un 422 del backend.
14. No se llama a `/api/metrics/alerts`; su baseline acumulativo no satisface el requisito PM.
15. Los meses ausentes se completan con outcome cero, una base cero no produce porcentaje ni alerta y no se evalúan meses sin tres antecedentes.
15. Se respetan carga, vacío y error con los estilos existentes.
16. No se modifica el contrato de `/api/metrics/alerts` ni se implementan cambios de backend en esta fase.

## Evidencia del frontend existente

- El dashboard muestra la cabecera y los gráficos en `frontend/src/App.tsx`.
- Los gráficos están debajo de KPIs en el layout actual.
- Existe `Card`, `CardHeader`, `CardTitle`, `CardDescription` y `CardContent` reutilizable.
- Existe `Skeleton` para carga.
- Existe `formatCurrency` y `formatPercent` para presentación.
- El frontend no tiene actualmente tipos ni llamadas para `MetricsAlert` o `MetricsSummaryItem`.

## Fuera de alcance

- Cambios de endpoint o respuesta backend.
- Implementación de componentes o llamadas.
- Cambios al cálculo de backend.
- Persistencia del umbral.
- Nuevos filtros además de fechas y umbral.
- Comparativas B2B/B2C en esta funcionalidad.

## Supuestos a confirmar con el PM

- “Periodo” significa mes calendario y los tres antecedentes son los tres meses calendario inmediatamente anteriores.
- Se insertan meses sin movimientos con outcome cero dentro del rango disponible; no se inventan periodos anteriores a los datos. Si la media móvil da cero, no se calcula porcentaje ni se genera alerta.
- Si se selecciona fecha inicial, se consulta el historial desde el primer día del mes tres meses antes, pero solo se presentan filas del rango visible.
- El umbral se aplica inmediatamente al cálculo local al cambiarlo; confirmar si se prefiere un botón explícito para aplicar.
- El filtro de fechas compartido no persiste al navegar ni al recargar.
