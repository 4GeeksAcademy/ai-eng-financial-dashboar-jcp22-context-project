# Especificación: Filtro por rango de fechas

## Objetivo

Agregar al dashboard dos inputs opcionales de fecha en su parte superior: fecha de inicio y fecha de fin. El rango seleccionado debe filtrar todos los datos visibles de KPIs y gráficos. Si ambos inputs están vacíos, el dashboard debe mostrar el conjunto completo disponible.

## Fuentes verificadas

- ❓ No fue posible comprobar `/docs` ni `/openapi.json` en vivo en esta revisión: el servicio local en `localhost:8000` rechazó la conexión. Las etiquetas ✅ siguientes se refieren a la evidencia histórica de `api-evidence.md` y al código backend disponible, no a una verificación del servicio actual.
- ✅ `/api/metrics/facets` existe y responde con `min_date` y `max_date`.
- ✅ `/api/metrics` acepta `start_date` y `end_date` como parámetros opcionales de tipo fecha.
- ✅ `/api/metrics/summary` acepta `start_date` y `end_date` opcionales.
- ✅ `/api/metrics/categories/top` y `/api/metrics/alerts` también aceptan `start_date` y `end_date`, según el código y la evidencia histórica.
- ✅ Live: `/api/metrics/facets` devolvió `min_date="2025-12-02"` y `max_date="2026-11-27"`.
- ✅ Live: `GET /api/metrics?start_date=2026-01-01&end_date=2026-01-31` devolvió movimientos dentro de enero.
- ✅ Live: `GET /api/metrics/summary?group_by=month&start_date=2026-01-01&end_date=2026-01-31` devolvió solo el periodo `2026-01`.
- ❌ El frontend actual no incluye un filtro ni envía `start_date` o `end_date`; su fetch solo llama a `/api/metrics` sin query.
- ✅ Decisión propuesta: el filtro no persiste al navegar ni al recargar; se mantiene solo mientras la página está montada. Es un supuesto que debe confirmar el PM.

## Contrato de API

### Facets

```text
GET /api/metrics/facets
```

✅ Respuesta histórica verificada en `api-evidence.md` y modelo disponible en backend. ❓ El OpenAPI en vivo no pudo comprobarse en esta revisión.

```typescript
interface MetricsFacets {
  operation_types: ("income" | "outcome")[];
  business_types: ("B2B" | "B2C")[];
  categories: (
    | "suppliers"
    | "sales"
    | "operational"
    | "administrative"
    | "others"
  )[];
  min_date: string;
  max_date: string;
}
```

- ✅ `min_date` y `max_date` son fechas ISO del conjunto disponible.
- ✅ `categories` es una lista global; no está separada por segmento B2B/B2C.
- ✅ El frontend debe usar `min_date` y `max_date` como límites iniciales del selector.

### Movimientos

```text
GET /api/metrics?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
```

✅ El endpoint y sus filtros constan en el código backend y la evidencia histórica.

✅ Según la implementación y la evidencia histórica, `start_date` y `end_date` son opcionales. Cuando alguno se omite:

- ✅ Solo `start_date`: se incluyen movimientos desde esa fecha.
- ✅ Solo `end_date`: se incluyen movimientos hasta esa fecha.
- ✅ Ambos vacíos: se incluye todo el rango disponible.

- ✅ El código declara fechas como tipo `date`, equivalente al formato `YYYY-MM-DD`.
- ❓ No se pudo volver a comprobar el esquema vivo de OpenAPI en esta ejecución.

## Tipos TypeScript propuestos

Agregar a `frontend/src/lib/financial-types.ts`:

```typescript
export type IsoDate = `${number}-${number}-${number}`;

export interface MetricsFacets {
  operation_types: OperationType[];
  business_types: BusinessType[];
  categories: Category[];
  min_date: string;
  max_date: string;
}

export interface DateRangeFilterValue {
  startDate: string;
  endDate: string;
}
```

`startDate` y `endDate` deben representar `""` cuando el input está vacío o una fecha ISO válida `YYYY-MM-DD`.

## Componentes propuestos

### `DateRangeFilter`

Responsabilidad:

- Mostrar dos inputs opcionales de fecha.
- Mostrar el rango disponible obtenido de `/api/metrics/facets`.
- Permitir limpiar cada input.
- Validar las relaciones entre ambos extremos.
- Emitir el rango válido al contenedor principal.

Props propuestas:

```typescript
interface DateRangeFilterProps {
  value: DateRangeFilterValue;
  minDate?: string;
  maxDate?: string;
  loading?: boolean;
  disabled?: boolean;
  onChange: (value: DateRangeFilterValue) => void;
  onClear: () => void;
}
```

Ubicación propuesta:

```text
frontend/src/components/dashboard/date-range-filter.tsx
```

Componente complementario reutilizable:

- Puede usar `Card`, `CardContent` y `Skeleton` existentes para envoltorio y carga.
- Debe seguir el tema oscuro y las variables de `frontend/src/index.css`.
- Los mensajes de error deben usar los colores existentes de `destructive`.

## Integración propuesta

`App` debe:

1. Cargar facets al montar.
2. Mantener el rango seleccionado.
3. Mantener estados independientes para facets y movimientos.
4. Refrescar el fetch de `/api/metrics` al cambiar el rango.
5. Recalcular KPIs y datos mensuales con los movimientos recibidos.
6. Enviar o omitir los query parameters según estén vacíos.

Ejemplo conceptual de query:

```typescript
const params = new URLSearchParams();

if (startDate) params.set("start_date", startDate);
if (endDate) params.set("end_date", endDate);

const query = params.toString();
const url = `${API_BASE_URL}/api/metrics${query ? `?${query}` : ""}`;
```

No se debe implementar otra llamada si ambos inputs están vacíos.

## Estados

### Carga inicial

- Mostrar skeleton o estado deshabilitado mientras se cargan facets.
- Mostrar KPI y gráficos existentes como skeleton mientras se carga `/api/metrics`.
- El rango disponible no debe mostrarse como vacío definitivo durante la carga.

### Facets cargadas

- Configurar los límites HTML `min` y `max` de cada input.
- Mostrar texto como `Rango disponible: 2025-12-02 a 2026-11-27`.

### Vacío

- Si la API responde `[]` para un rango válido, los KPIs deben quedar en cero o sin datos y los gráficos deben mostrar su estado existente de “No data available”.
- Vaciar ambos inputs debe volver a mostrar todo el rango.

### Error

- Si falla `/api/metrics/facets`, deshabilitar temporalmente los límites por defecto o mostrar un mensaje sin bloquear el dashboard.
- Si falla `/api/metrics`, conservar un estado de error visible y no sustituir datos anteriores por resultados vacíos.
- Mantener el patrón existente basado en `border-destructive/30`, `bg-destructive/10` y `text-destructive-foreground`.

### Estado inválido

- `startDate > endDate` es un estado inválido y no debe enviarse a la API.
- Mostrar validación junto al filtro.
- ❌ No asumir que la API devuelve HTTP 422 para un rango invertido; el backend no valida explícitamente el orden de las fechas.
- Mantener los últimos datos válidos hasta que el rango vuelva a ser válido o ambos campos se limpien.

## Contrato de datos

```typescript
interface DateRangeFilterState {
  range: DateRangeFilterValue;
  facets: MetricsFacets | null;
  loadingFacets: boolean;
  loadingMovements: boolean;
  facetsError: string | null;
  movementsError: string | null;
  validationError: string | null;
}
```

El estado puede residir en `App` inicialmente. Si se extrae un hook, el contrato mínimo debe conservar `range`, `facets`, estados de carga/error y la acción de actualización.

## Casos límite

| Caso | Comportamiento esperado |
|---|---|
| Ambos vacíos | Fetch sin query parameters; mostrar todos los datos disponibles. |
| Solo fecha inicial | Enviar solo `start_date`; no enviar `end_date`. |
| Solo fecha final | Enviar solo `end_date`; no enviar `start_date`. |
| Fecha inicial igual a fecha final | Enviar ambas fechas; filtrar ese único día. |
| Fecha fuera del rango disponible | Bloquear con `min`/`max`; mostrar error de validación si el valor llega por teclado o URL futura. |
| Fecha inicial posterior a fecha final | No llamar a la API con el rango inválido; mostrar mensaje. |
| Formato diferente de `YYYY-MM-DD` | No aceptar ni enviar el valor; mostrar error de formato. |
| Sin movimientos en el rango | Mostrar estado vacío en KPI/gráficos. |
| Cambio rápido de fechas | Evitar que una respuesta anterior reemplace una solicitud posterior. |
| Facets falla | Permitir el uso con formato de fecha y validación de relación, sin rango disponible visible. |
| Movimientos falla | Mostrar error de carga y conservar controles y rango seleccionado. |
| Rango invertido | ✅ Bloquearlo en la interfaz y no enviar la petición. ❓ No se confirmó en vivo el código HTTP de la API; no depender de un 422 para este caso. |
| Fecha con formato inválido | Mostrar el error y conservar el valor seleccionado. ✅ El tipo `date` del backend valida el formato; ❓ no se verificó el HTTP actual. |

## Criterios de aceptación

1. Junto a la cabecera superior del dashboard aparecen una fecha inicial y una fecha final opcionales.
2. El texto mostrado junto a los inputs procede de `GET /api/metrics/facets`; no debe estar escrito en la interfaz como rango fijo.
3. Los inputs usan formato `YYYY-MM-DD`.
4. Cuando ambos están vacíos, no se añaden query parameters y se muestran todos los datos.
5. Cuando solo está vacía una fecha, solo se envía el parámetro correspondiente.
6. Cuando ambas están completas y son válidas, ambas se envian a `/api/metrics` con nombres `start_date` y `end_date`.
7. El rango filtra los valores usados para recalcular KPIs y series mensuales.
8. `start_date > end_date` no provoca una llamada a la API y muestra validación inmediata.
9. Fechas fuera de `min_date`/`max_date` quedan impedidas por el control o señaladas como inválidas.
10. Durante la carga se muestran skeletons o indicadores existentes.
11. Un resultado vacío muestra “No data available” en los gráficos y datos vacíos coherentes en los KPI.
12. Un error de facets no impide que el dashboard permanezca usable y que el resto de estados siga informado.
13. Un error de movimientos muestra el mensaje existente del dashboard y no altera silenciosamente el rango seleccionado.
14. El filtro no modifica componentes de alertas o comparación que aún no existan en esta fase.

## Fuera de alcance

- Implementación de componentes o llamadas.
- Cambios de endpoint.
- Persistencia del rango en `localStorage`, URL o navegación; al recargar o navegar se restablece.
- Filtros por categoría, operación o tipo de negocio.
- Selección rápida de periodos, como “Últimos 30 días”.
- Fechas relativas o timezone.

## Supuestos a confirmar con el PM

- El rango vive solo en memoria y se restablece al navegar o recargar.
- Las fechas fuera de `min_date`/`max_date` globales se bloquean en la interfaz, aunque el servidor pudiera aceptar y devolver un conjunto vacío.
- Un rango invertido no se envía; no se espera una validación HTTP del backend.
