# Especificación: Comparación de ingresos B2B vs B2C

## Objetivo

Crear una página nueva con dos secciones paralelas, B2B y B2C. Cada sección presenta hasta cinco categorías de ingreso, ordenadas por monto, con nombre, total y porcentaje sobre el ingreso total de su grupo. Debajo de ambas secciones, un solo gráfico compara el ingreso total de B2B y B2C. La página permite filtrar opcionalmente por fecha.

## Evidencia y contrato de API

Convenciones: ✅ confirmado por contrato, evidencia viva o implementación; ❌ no soportado o contradicho por la API actual; ❓ no confirmado o sujeto a una condición.

- ✅ La documentación OpenAPI está disponible en `/docs` y el esquema se expone en `/openapi.json`; `frontend/specs/api-evidence.md` registra respuestas vivas de estos contratos.
- ✅ `GET /api/metrics/categories/top` admite `operation_type`, `limit`, `start_date`, `end_date` y `business_type`. `business_type` acepta `B2B` o `B2C`; fechas son opcionales y tienen formato `YYYY-MM-DD`.
- ✅ Las fechas se filtran de forma inclusiva (`create_date >= start_date` y `create_date <= end_date`).
- ✅ Para cada segmento, pedir categorías de ingreso con `operation_type=income&limit=5&business_type=B2B` o `business_type=B2C`; añadir las fechas seleccionadas cuando existan.
- ✅ El endpoint agrega los montos por categoría, ordena de mayor a menor y luego limita la respuesta.
- ✅ Cada resultado tiene `category`, `operation_type` y `total_amount`.
- ❌ La respuesta no contiene el porcentaje de cada categoría ni un total general del grupo.
- ✅ En el conjunto actual, `/api/metrics/facets` devuelve una lista global de cinco categorías y la generación actual de ingresos usa solo `sales` y `others`; por tanto, `limit=5` devuelve todas las categorías de ingreso que existen hoy, aunque puede devolver menos de cinco filas.
- ❓ La API no garantiza un total general independiente si en el futuro hay más de cinco categorías válidas. En ese caso, sumar las cinco filas devueltas no representaría necesariamente el total de ingreso del grupo. Hace falta aumentar el límite hasta cubrir todas las categorías o exponer un total de ingresos no truncado.
- ✅ `GET /api/metrics/facets` devuelve `operation_types`, `business_types`, `categories`, `min_date` y `max_date`.
- ❌ `facets.categories` es una lista plana global: no contiene categorías separadas por B2B/B2C ni identifica cuáles son top por segmento. Los importes, el ranking y la pertenencia a cada top deben venir de la consulta `/categories/top`; usar facets como catálogo/validación de nombres, no como fuente del ranking.
- ❌ `/api/metrics/facets` no admite parámetros de negocio ni fechas; el rango que devuelve es global.
- ❌ El backend no valida explícitamente que `start_date <= end_date`; la interfaz debe impedir enviar un rango invertido.
- ❓ El backend admite un máximo de 20 resultados por `limit`; si el catálogo creciera por encima de ese máximo, la API actual no permitiría recuperar todas las categorías con ese endpoint.

### Procedencia de la evidencia

- `frontend/specs/api-evidence.md`: contratos, ejemplos vivos de categorías, facets y filtro `business_type`.
- `backend/app/routes.py`: modelos `MetricsFacets` y `TopCategoryItem`; `get_top_categories`, `build_top_categories`, `build_metrics_facets` y el filtro de fechas.
- `frontend/src/App.tsx`: la aplicación actual carga solo `/api/metrics`; todavía no integra facets ni categorías/top.
- No hay un directorio `docs/` en el repositorio; la referencia a `/docs` corresponde a la documentación servida por FastAPI, no a documentación local.

## Flujo de datos y cálculos

1. Al abrir la página, solicitar una vez `GET /api/metrics/facets`.
2. En paralelo, solicitar dos veces `GET /api/metrics/categories/top`, una por cada `business_type`, con `operation_type=income` y `limit=5`.
3. Al cambiar las fechas, repetir las dos consultas de top con los mismos valores seleccionados. Enviar solo los parámetros de fecha que no estén vacíos.
4. Para cada grupo:
   - `totalAmount` es `total_amount` de cada elemento.
   - `groupIncomeTotal` es la suma de los ingresos de **todas** las categorías de ese segmento dentro del filtro de fechas.
   - `percentOfGroup = totalAmount / groupIncomeTotal * 100`.
5. El gráfico compara exactamente `groupIncomeTotal` de B2B y B2C para el mismo rango; no debe sumar ambas series ni usar la suma de los porcentajes.

Con el catálogo fijo actual de cinco categorías, la respuesta con `limit=5` incluye todas las categorías disponibles; las categorías ausentes en un grupo no contribuyen al total. Mantener explícito este supuesto. Si el contrato/dataset permite más de cinco categorías, no usar la suma de las filas visibles como denominador: recuperar el total completo mediante un límite suficiente (hasta 20 según el contrato actual) o ampliar la API para devolverlo. La solución futura debe conservar la regla de que el total incluye categorías fuera del top visible.

La capa de datos debe comprobar `response.ok` antes de parsear JSON, de acuerdo con el patrón frontend existente. Los importes y porcentajes se formatean con utilidades compartidas si son compatibles; el proyecto actual presenta moneda USD y porcentajes con una cifra decimal.

## Tipos propuestos

Añadir al dominio financiero (`frontend/src/lib/financial-types.ts`):

```typescript
export type IsoDate = `${number}-${number}-${number}`;

export interface MetricsFacets {
  operation_types: OperationType[];
  business_types: BusinessType[];
  categories: Category[];
  min_date: IsoDate;
  max_date: IsoDate;
}

export interface TopCategoryItem {
  category: Category;
  operation_type: OperationType;
  total_amount: number;
}

export interface DateRangeFilterValue {
  startDate: IsoDate | "";
  endDate: IsoDate | "";
}

export interface IncomeCategoryRow {
  category: Category;
  totalAmount: number;
  percentOfGroup: number;
}

export interface BusinessIncomeComparison {
  businessType: BusinessType;
  categories: IncomeCategoryRow[];
  totalIncome: number;
}
```

`IsoDate` documenta el formato; el control y la validación deben confirmar una fecha calendario válida, no confiar solo en el alias de TypeScript. Los tipos de respuesta conservan los nombres `snake_case` de la API; los tipos de vista pueden usar `camelCase`.

## Componentes propuestos

Ubicaciones sugeridas, siguiendo la convención `kebab-case` y el agrupamiento actual:

- `frontend/src/pages/b2b-b2c-comparison-page.tsx` — compone el encabezado, el filtro, los paneles paralelos y el gráfico.
- `frontend/src/components/dashboard/business-income-panel.tsx` — recibe un grupo y muestra su lista de categorías, totales y porcentajes.
- `frontend/src/components/dashboard/income-comparison-chart.tsx` — un único gráfico con dos valores (B2B y B2C), etiquetas accesibles y tooltip monetario.
- `frontend/src/components/dashboard/date-range-filter.tsx` — dos controles opcionales `date` con formato `YYYY-MM-DD`, acción para limpiar y validación.
- Las llamadas HTTP y el mapeo/validación de respuestas deben quedar en una función de datos compartida, separada del render.

Props esenciales:

```typescript
interface BusinessIncomePanelProps {
  data: BusinessIncomeComparison;
  loading: boolean;
}

interface IncomeComparisonChartProps {
  data: Pick<BusinessIncomeComparison, "businessType" | "totalIncome">[];
  loading: boolean;
}

interface DateRangeFilterProps {
  value: DateRangeFilterValue;
  minDate?: IsoDate;
  maxDate?: IsoDate;
  disabled?: boolean;
  error?: string | null;
  onChange: (value: DateRangeFilterValue) => void;
  onClear: () => void;
}
```

El frontend actual no declara un router y `package.json` no incluye una dependencia de routing. La ruta y navegación de esta nueva página deben integrarse con la solución de navegación acordada para el producto; no asumir una librería nueva en esta spec.

## Contrato de consulta

Ejemplos sin fechas:

```text
GET /api/metrics/facets
GET /api/metrics/categories/top?operation_type=income&limit=5&business_type=B2B
GET /api/metrics/categories/top?operation_type=income&limit=5&business_type=B2C
```

Con rango completo, por ejemplo:

```text
GET /api/metrics/categories/top?operation_type=income&limit=5&business_type=B2B&start_date=2026-01-01&end_date=2026-01-31
```

`start_date` y `end_date` se envían independientemente: si solo una tiene valor, enviar solo esa. Si ambas están vacías, no adjuntar parámetros de fecha.

## Estados de interfaz

- **Carga inicial:** esqueletos para ambos paneles y el gráfico; mantener las tres áreas en su disposición final para evitar saltos.
- **Carga por cambio de fecha:** indicar actividad en datos y gráfico sin mostrar resultados de una respuesta anterior como si pertenecieran al nuevo rango.
- **Éxito con datos:** mostrar hasta cinco categorías en cada panel y el total correspondiente en el gráfico.
- **Grupo sin ingresos:** total `0`; lista con estado vacío y porcentaje mostrado como `—` para evitar división por cero; el gráfico conserva el grupo con valor `0`.
- **Error de facets:** mostrar un error recuperable para el catálogo; no sustituir silenciosamente la lista por categorías codificadas localmente.
- **Error de top de un grupo:** informar qué segmento falló. No presentar un total parcial como si fuera completo; permitir reintento.
- **Error de top en ambos grupos:** mantener filtros visibles y mostrar error global con acción de reintento.
- **Rango inválido:** mostrar validación junto al filtro y no llamar a la API hasta corregirlo.

Las dos consultas de top y facets deben tener carga/error distinguibles para evitar que el fallo de un grupo se confunda con una respuesta vacía. Ante solicitudes solapadas por cambios rápidos de fecha, cancelar la anterior o descartar su respuesta si ya no corresponde al filtro vigente.

## Casos límite

| Caso | Comportamiento esperado |
|---|---|
| Sin fechas | Consultar todo el rango disponible, sin parámetros de fecha. |
| Solo fecha inicial o final | Enviar solo el parámetro presente. |
| Mismo día en ambos extremos | Consultar ese día; los límites son inclusivos. |
| Inicio posterior al final | Error inmediato y ninguna consulta de top. |
| Fecha con formato incorrecto o imposible | Rechazar antes de consultar; no enviar el valor. |
| Fecha anterior/posterior al rango de facets | Mostrar validación con los límites globales; no asumir que la API valida el rango. |
| Facets lista vacía o incompleta | No inventar categorías. Mostrar error/estado vacío y preservar el error de datos si falla la consulta. |
| Menos de cinco resultados | Mostrar solo los resultados recibidos; no crear filas ficticias. |
| Cero ingresos en el grupo | Mostrar total cero, porcentaje `—` y valor cero en el gráfico. |
| Categoría con `total_amount = 0` | Mostrarla solo si la API la devuelve; porcentaje cero si el total del grupo es positivo. |
| Respuesta con `operation_type` inesperado | Tratarla como error de contrato y no mezclarla con ingresos. |
| Falla una consulta B2B/B2C | Marcar el segmento como error y no dar apariencia de comparación completa. |
| Respuesta antigua tras cambiar fechas | Ignorarla o cancelar la petición para no sobrescribir los datos actuales. |
| Aparecen más categorías que el límite solicitado | No calcular el total de grupo a partir del top parcial; requerir cobertura completa o total agregado. |

## Criterios de aceptación

1. Existe una página nueva con dos secciones en paralelo, una B2B y otra B2C.
2. Cada sección muestra el nombre, el monto y el porcentaje sobre el total de ingreso del mismo grupo, ordenados por monto descendente y con un máximo de cinco categorías.
3. Los nombres se cotejan con el catálogo global de `GET /api/metrics/facets`; la API de top determina qué categorías y montos pertenecen a cada segmento.
4. Las consultas envían `business_type=B2B` o `business_type=B2C`, `operation_type=income` y `limit=5`; fechas opcionales usan `start_date` y `end_date`.
5. El único gráfico de comparación presenta el total de ingreso B2B y B2C para el mismo periodo.
6. El denominador de porcentajes y cada valor del gráfico incluyen todas las categorías de ingreso del grupo, no solo las cinco visibles. El supuesto actual (cinco categorías globales como máximo) debe quedar cubierto o sustituirse por un contrato de total completo antes de ampliar el catálogo.
7. El filtro acepta fechas opcionales `YYYY-MM-DD`, incluye los extremos y bloquea fechas inválidas o rangos invertidos antes de llamar a la API.
8. Cargas, grupo vacío, error de facets, error parcial de un segmento y error total tienen estados visibles distintos.
9. La interfaz no presenta un porcentaje calculado a partir de un denominador parcial ni un gráfico parcial como comparación completa.

## Fuera de alcance

- Cambios a endpoints o a la implementación del backend.
- Filtros distintos de fecha y tipo de negocio.
- Persistencia del rango en URL, almacenamiento local o sesión.
- Mostrar categorías sin datos como filas con cero.
- Reemplazar el dashboard existente o rediseñar sus componentes generales.
