# Especificación de componentes

Esta fase describe la interfaz prevista para las tres funcionalidades. No implementa componentes. Las respuestas y parámetros se referencian desde [`api-types.ts`](api-types.ts) y [`param-types.ts`](param-types.ts); los tipos de vista derivados se calculan en la capa de datos y no amplían esos contratos.

## Reutilización existente

- `Card`, `CardHeader`, `CardTitle`, `CardDescription` y `CardContent` de `frontend/src/components/ui/card.tsx` para filtros y superficies de datos.
- `Skeleton` de `frontend/src/components/ui/skeleton.tsx` para cargas con dimensiones estables.
- `DashboardHeader` de `frontend/src/components/dashboard/dashboard-header.tsx` en el dashboard actual.
- `formatCurrency` de `frontend/src/lib/financial-utils.ts` para importes USD.
- `IncomeOutcomeChart` de `frontend/src/components/dashboard/income-outcome-chart.tsx` como referencia de composición Recharts, `Card` y carga; no se reutiliza directamente para el gráfico B2B/B2C porque su serie y contrato son distintos.
- Mantener el patrón de error existente en `frontend/src/App.tsx` (mensaje accesible con los estilos destructive). No se crea una primitiva de error nueva.

## Filtro de fechas

### `DateRangeFilter`

- **Dónde va:** `frontend/src/components/dashboard/date-range-filter.tsx`. En el dashboard, aparece debajo de `DashboardHeader` y antes de los KPIs; se reutiliza en la comparativa.
- **Responsabilidad:** Editar los límites inclusivos del rango común. El contenedor carga `GET /api/metrics/facets`, aplica el rango a los datos visibles y comparte el mismo valor con las otras funcionalidades.
- **Props:**

```typescript
interface DateRangeFilterProps {
  value: DateRangeFilter;
  facets: FacetsResponse | null;
  loading: boolean;
  error: string | null;
  disabled?: boolean;
  onChange: (value: DateRangeFilter) => void;
  onClear: () => void;
}
```

`DateRangeFilter` viene de `param-types.ts`; `FacetsResponse`, de `api-types.ts`. Los inputs representan `YYYY-MM-DD`; el límite vacío se omite al construir la consulta, aunque el tipo de API también permite `null`.

- **Carga:** Mientras se obtienen facets, mostrar `Skeleton` o deshabilitar los inputs; no presentar límites vacíos como definitivos.
- **Vacío:** Ambos límites vacíos significan todo el rango disponible. También se permite fijar solo inicio o solo fin.
- **Error:** Mostrar error de facets sin bloquear el dashboard. **Supuesto:** mantener los inputs utilizables sin límites HTML mientras facets no esté disponible, y seguir validando el formato y el orden localmente.
- **Interacciones:** Cambiar inicio/fin; limpiar un límite o ambos; rechazar fechas imposibles, inicio posterior al fin o fechas fuera de `min_date`/`max_date` cuando facets esté disponible. No emitir ni consultar un rango inválido. Cambiar el rango refresca KPIs, gráficos, alertas y ambas consultas de categorías.

**Supuesto de persistencia:** el rango vive mientras la vista está montada; no se guarda en URL ni almacenamiento y se restablece al recargar o salir de la vista, según [`date-range-filter.md`](date-range-filter.md).

## Alertas

### `AnomalyAlertsTable`

- **Dónde va:** `frontend/src/components/dashboard/anomaly-alerts-table.tsx`, debajo de los gráficos en el dashboard.
- **Responsabilidad:** Mostrar anomalías calculadas localmente a partir de `/api/metrics/summary`, con período, outcome, promedio móvil de tres períodos y aumento porcentual.
- **Props:**

```typescript
interface AnomalyAlertsTableProps {
  summary: SummaryResponse | null;
  facets: FacetsResponse | null;
  dateRange: DateRangeFilter;
  threshold: NonNullable<AlertsParams["threshold"]>;
  loading: boolean;
  error: string | null;
  onThresholdChange: (
    value: NonNullable<AlertsParams["threshold"]>,
  ) => void;
  onRetry: () => void;
}
```

`SummaryResponse` y `FacetsResponse` vienen de `api-types.ts`; `DateRangeFilter` y `AlertsParams` vienen de `param-types.ts`. El tipo de respuesta `AlertsResponse` documenta el endpoint, pero **no** es la fuente de esta tabla.

- **Carga:** Mostrar `Card` con `Skeleton` para encabezado y filas; conservar la estructura de la tabla.
- **Vacío:** Mostrar estado sin alertas si no hay períodos que cumplan las condiciones, si faltan tres períodos previos, si la base es cero o si la respuesta de summary está vacía.
- **Error:** Error recuperable para summary/facets con acción de reintento. No reemplazar datos anteriores por una lista vacía ante una petición fallida.
- **Interacciones:** El control de umbral inicia en `0.3`, acepta `0.01` a `1.0` inclusive y actualiza las filas localmente. Comparar con `increaseRatio > threshold`; el umbral nunca se envía a la API. Las fechas de consulta incluyen el lookback de tres meses, pero la tabla solo muestra períodos dentro del rango seleccionado.

**Decisión que resuelve el desajuste:** no llamar a `/api/metrics/alerts`: su `baseline_average` es el promedio acumulativo de períodos anteriores, no la media móvil de tres períodos. Consultar `/api/metrics/summary?group_by=month`; completar meses ausentes con outcome cero sin crear períodos anteriores a `facets.min_date`. No crear alertas con menos de tres meses previos o base cero. Ver [`anomaly-alerts.md`](anomaly-alerts.md).

**Supuesto de umbral:** los límites `0.01`–`1.0` y default `0.3` pertenecen al control local definidos por el requisito de producto; no son los límites del parámetro OpenAPI `AlertsParams.threshold`, que admite valores desde cero sin máximo.

## Comparativa B2B vs B2C

### `B2BvsB2CComparisonPage`

- **Dónde va:** `frontend/src/pages/b2b-b2c-comparison-page.tsx`; coordina el filtro compartido, la carga de facets y las dos consultas de categorías.
- **Responsabilidad:** Solicitar categorías de ingreso separadamente para `B2B` y `B2C` mediante `TopCategoriesParams`, y componer los paneles y el gráfico.
- **Props:** Ninguna; la página administra el rango, las respuestas y estados de carga/error.
- **Carga:** Mantener visibles las dos columnas y el gráfico en su disposición final; usar `Skeleton` por región. Cargar facets y los segmentos sin bloquear la vista completa.
- **Vacío:** Un segmento sin resultados muestra total cero y lista vacía; el gráfico conserva ambos segmentos con su valor, incluso si es cero.
- **Error:** Mantener error y reintento distinguibles por segmento. Si falla una consulta, no mostrar la comparación como completa ni calcular un total parcial para ese segmento.
- **Interacciones:** Reutilizar `DateRangeFilter`; en cada cambio, consultar ambos segmentos con `operation_type: "income"`, `limit: 20`, su `business_type` y las fechas presentes. El límite de fechas sigue siendo inclusivo.

**Supuesto de navegación:** la spec propone la ruta `/b2b-b2c-comparison`, pero la aplicación actual no tiene router. Para esta fase se asume que la página se integra como vista interna desde `App` sin añadir una dependencia de routing; confirmar con PM el mecanismo de navegación antes de implementarlo.

### `BusinessIncomePanel`

- **Dónde va:** `frontend/src/components/dashboard/business-income-panel.tsx`, una instancia por segmento en dos columnas paralelas.
- **Responsabilidad:** Mostrar segmento, total de ingresos y hasta cinco categorías ordenadas por monto, con nombre, total y porcentaje sobre el total del segmento.
- **Props:**

```typescript
interface BusinessIncomePanelProps {
  businessType: BusinessType;
  categories: TopCategoriesResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}
```

`BusinessType` y `TopCategoriesResponse` vienen de `api-types.ts`.

- **Carga:** Panel `Card` con `Skeleton` para total y filas.
- **Vacío:** Mostrar total cero, lista vacía y estado sin ingresos; no fabricar categorías. Si el total es cero, mostrar porcentaje como `—` para evitar división por cero.
- **Error:** Mensaje y reintento propios del segmento; no presentar un total parcial como completo.
- **Interacciones:** Los cambios de fecha vienen del filtro común; el panel no mantiene filtros independientes.

### `IncomeComparisonChart`

- **Dónde va:** `frontend/src/components/dashboard/income-comparison-chart.tsx`, debajo de los dos paneles y en una sola visualización compartida.
- **Responsabilidad:** Comparar el ingreso total B2B con el total B2C para el mismo rango.
- **Props:**

```typescript
interface IncomeComparisonChartProps {
  b2bCategories: TopCategoriesResponse | null;
  b2cCategories: TopCategoriesResponse | null;
  loading: boolean;
  error: string | null;
}
```

`TopCategoriesResponse` viene de `api-types.ts`. Los totales se derivan sumando todas las categorías recibidas antes de limitar cada panel a cinco filas.

- **Carga:** `Card` y `Skeleton` con el tamaño final del gráfico.
- **Vacío:** Mantener B2B y B2C visibles con total cero; no ocultar un segmento sin resultados.
- **Error:** Mostrar estado de comparación incompleta si alguna respuesta falló; no graficar como total válido una suma parcial.
- **Interacciones:** Sin filtros propios; se actualiza al cambiar el rango o al reintentar una consulta desde su panel.

**Supuesto sobre el total:** pedir `limit=20` y sumar todos los elementos devueltos; mostrar solo las primeras cinco categorías en cada panel. Esto representa el total completo con el catálogo actual, pero requeriría un agregado nuevo de API si en el futuro hubiera más de 20 categorías. La lista `facets.categories` es global y no sustituye los resultados por segmento. Ver [`b2b-b2c-comparison.md`](b2b-b2c-comparison.md).
