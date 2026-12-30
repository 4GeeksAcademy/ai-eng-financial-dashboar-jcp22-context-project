# Especificación: Tabla de alertas de anomalías

## Objetivo

Mostrar bajo los gráficos una tabla de anomalías de gastos. Para cada periodo debe presentar:

- Periodo.
- Outcome del periodo.
- Media móvil de los tres periodos anteriores.
- Incremento porcentual respecto a esa media.

El umbral configurable representa el incremento mínimo de un periodo respecto a su base histórica. Debe aceptar valores decimales entre `0.01` y `1.0`, ambos inclusivos, y debe iniciar en `0.3` (`30%`).

## Fuentes API verificadas

- ✅ `/docs` y `/openapi.json` existen y describen `GET /api/metrics/alerts`.
- ✅ `/api/metrics/alerts` acepta `threshold`, `group_by`, `start_date`, `end_date` y `business_type`.
- ✅ Live: `threshold=0.3&group_by=month&start_date=2025-12-02&end_date=2026-11-27&business_type=B2B` devolvió `200`.
- ✅ Live: `threshold=-0.01` devolvió `422` porque el backend exige `threshold >= 0`.
- ✅ Live: `threshold=1.1` devolvió `200` con `[]`; por tanto, el backend no impone el máximo PM.
- ✅ La respuesta de `/api/metrics/alerts` contiene `period`, `outcome_total`, `baseline_average` e `increase_ratio`.
- ✅ Live: `increase_ratio` es decimal; por ejemplo `0.4324` representa `43.24%`.
- ✅ `/api/metrics/summary` acepta `group_by`, `start_date`, `end_date`, `category`, `operation_type` y `business_type`.
- ✅ Live: `/api/metrics/summary?group_by=month&start_date=2025-12-02&end_date=2026-11-27` devolvió una serie mensual con `period`, `income`, `outcome` y `net`.
- ❌ La API no calcula una media móvil de los tres periodos anteriores: acumula todos los periodos anteriores en `baseline_average`.
- ❌ La API no rechaza el máximo esperado de `1.0`; su único límite declarado es `threshold >= 0`.
- ❌ El frontend actual no tiene tabla ni consumo de `/api/metrics/alerts`.
- ❓ No existe una decisión previa sobre si el selector de umbral debe enviar cambios inmediatamente o esperar una acción explícita.

## Desajustes PM vs API

| Hallazgo | PM | API actual | Resolución propuesta |
|---|---|---|---|
| Baseline | Media móvil de los tres periodos anteriores. | Promedio acumulativo de todos los periodos anteriores. | Obtener la serie mensual de `/api/metrics/summary` y calcular en frontend `baselineAverage = average(last3OutcomeBeforePeriod)`. |
| Umbral mínimo | `0.01` mínimo. | `0` mínimo. | Validar `0.01 <= threshold <= 1.0` en frontend y no enviar valores fuera del rango. |
| Umbral máximo | `1.0` máximo. | Sin máximo. | Bloquear valores superiores a `1.0` en el control. |
| Fecha inicial/final | Debe respetar el filtro compartido. | Sí acepta `start_date` y `end_date`. | Incluir ambas fechas en `/api/metrics/summary` y `/api/metrics/alerts` solo si son válidas y no están vacías. |
| Formato de incremento | Porcentaje visible. | Decimal en `increase_ratio`. | Mostrar el cálculo local multiplicado por `100` y con dos decimales si se conserva el endpoint de alerts. |

## Contrato de datos de API

### Respuesta live de `/api/metrics/alerts`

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

### Respuesta live de `/api/metrics/summary`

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

La API actual no puede producir la tabla PM con su campo `baseline_average` acumulativo. La implementación futura debe calcular una media móvil consistente usando `/api/metrics/summary`.

1. Solicitar `/api/metrics/summary` con `group_by=month` y el rango compartido.
2. Ordenar los resultados por `period` de forma ascendente.
3. Para cada periodo con al menos tres periodos previos:
   - Tomar el `outcome` de los tres periodos anteriores.
   - Calcular `movingAverage = sum(lastThreeOutcomes) / 3`.
   - Calcular `increaseRatio = (outcome - movingAverage) / movingAverage`.
   - Añadir la fila solo si `movingAverage > 0` e `increaseRatio > threshold`.
4. Omitir periodos sin tres antecedentes.

Ejemplo:

```text
Tres outcomes previos: [103378.98, 99747.17, 24863.08]
Media móvil: (103378.98 + 99747.17 + 24863.08) / 3
Outcome actual: 88076.90
Incremento: ((88076.90 - media) / media) * 100
```

### Uso de `/api/metrics/alerts`

El endpoint puede utilizarse como fuente secundaria o de compatibilidad, pero no debe ser la única fuente de la tabla mientras conserve el promedio acumulativo.

- El spec permite enviar `threshold` a `/api/metrics/alerts` solo si está dentro de `[0.01, 1.0]`.
- Los periodos visibles deben basarse en la tabla calculada con `/api/metrics/summary`.
- No debe mostrarse `baseline_average` recibido por `/api/metrics/alerts` porque no representa la media móvil requerida.
- Si no se adopta `/summary`, no se considera cumplido el criterio de media móvil de tres periodos.

## Query propuesta

```text
GET /api/metrics/summary
  ?group_by=month
  &start_date=<YYYY-MM-DD>
  &end_date=<YYYY-MM-DD>

GET /api/metrics/alerts
  ?threshold=<ratio>
  &group_by=month
  &start_date=<YYYY-MM-DD>
  &end_date=<YYYY-MM-DD>
```

Los parámetros `start_date` y `end_date` son opcionales para ambos endpoints. Cuando están vacíos se deben omitir. `threshold` siempre debe enviarse como valor local validado.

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
- Mostrar indicadores separados para summary y alerts si ambas llamadas forman parte de la integración.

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
- Si falla `/api/metrics/alerts` y `/summary` fue suficiente para calcular la tabla, puede no bloquear la tabla.
- Si el endpoint alternativo es parte obligatoria de la implementación, fallar de forma visible con el mismo patrón de error existente.
- No ocultar silenciosamente los errores.

## Casos límite

| Caso | Comportamiento esperado |
|---|---|
| Menos de 3 periodos previos | El periodo no tiene fila hasta existir tres antecedentes. |
| Moving average igual a `0` | No calcular porcentaje ni marcar anomalía. |
| Moving average negativa o positiva | Usar el promedio numérico de los tres outcomes; solo se considera anomalía si el aumento es estrictamente mayor que el umbral. |
| Umbral `0.01` | Permitido. |
| Umbral `1.0` | Permitido y equivale a `100%`. |
| Umbral vacío | Estado inválido; conservar el último umbral válido. |
| Umbral menor a `0.01` | Mostrar error y no recalcular. |
| Umbral mayor a `1.0` | Mostrar error y no recalcular. |
| Fechas vacías | Omitir ambas fechas y calcular sobre todos los periodos disponibles. |
| Solo fecha inicial | Enviar solo `start_date` a summary/alerts. |
| Solo fecha final | Enviar solo `end_date` a summary/alerts. |
| Inicio posterior a fin | No llamar; reutilizar la validación de la Funcionalidad 1. |
| Resultado summary vacío | Mostrar estado vacío y mensaje de no anomalías solo si no hay error. |
| Cambios rápidos del umbral | Evitar recalculos obsoletos o carreras de estado. |
| API devuelve `422` | Mostrar error de validación y conservar el último valor válido. |
| Periodos desordenados | Ordenar por `period` antes de calcular la media móvil. |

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
11. Las fechas compartidas de la Funcionalidad 1 se incluyen en las llamadas de summary y alerts.
12. Si una fecha queda vacía, se omite el query parameter correspondiente.
13. Si el rango es inválido, no se llama a summary ni alerts.
14. El contenido de `baseline_average` acumulativo de `/api/metrics/alerts` no se muestra como media móvil PM.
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
