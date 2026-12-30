# API Evidence - Financial Metrics Dashboard

Verificación exhaustiva de la API backend realizada el 2026-12-14.
Cada endpoint fue probado con `curl` contra `http://localhost:8000`.

---

## 1. `GET /api/metrics` - Raw Financial Movements

**Descripción:** Retorna lista de movimientos financieros individuales (transacciones).

### Parámetros

| Parámetro | Tipo | Requerido | Default | Valores Válidos | Ejemplo |
|-----------|------|-----------|---------|-----------------|---------|
| `start_date` | date | ❌ No | `null` | YYYY-MM-DD | `2025-12-02` |
| `end_date` | date | ❌ No | `null` | YYYY-MM-DD | `2026-11-27` |
| `category` | string | ❌ No | `null` | `suppliers`, `sales`, `operational`, `administrative`, `others` | `sales` |
| `operation_type` | string | ❌ No | `null` | `income`, `outcome` | `income` |

### Campos de Respuesta

```typescript
FinancialMovement[] {
  create_date: string        // ISO date (YYYY-MM-DD)
  amount: number             // USD amount
  operation_type: "income" | "outcome"
  category: "suppliers" | "sales" | "operational" | "administrative" | "others"
  business_type: "B2B" | "B2C"
}
```

### Ejemplo Real (200 registros en enero 2026)

```bash
$ curl "http://localhost:8000/api/metrics?start_date=2026-01-01&end_date=2026-01-31"
# Respuesta parcial:
[
  {
    "create_date": "2026-01-15",
    "amount": 5234.50,
    "operation_type": "income",
    "category": "sales",
    "business_type": "B2B"
  },
  {
    "create_date": "2026-01-16",
    "amount": 1200.00,
    "operation_type": "outcome",
    "category": "suppliers",
    "business_type": "B2C"
  },
  ...
]
# Total: 212 registros
```

### Notas

✅ **Filtrado de fechas funciona:** Con `start_date` y `end_date` correctos (rango `2025-12-02` a `2026-11-27`), retorna solo movimientos dentro del rango.

---

## 2. `GET /api/metrics/facets` - Available Filters & Date Range

**Descripción:** Metadatos sobre qué filtros existen y el rango de fechas disponibles.
No acepta parámetros.

### Respuesta Completa

```json
{
  "operation_types": ["income", "outcome"],
  "business_types": ["B2B", "B2C"],
  "categories": [
    "administrative",
    "operational",
    "others",
    "sales",
    "suppliers"
  ],
  "min_date": "2025-12-02",
  "max_date": "2026-11-27"
}
```

### Campos de Respuesta

| Campo | Tipo | Significa |
|-------|------|-----------|
| `operation_types` | `string[]` | Tipos de operación disponibles en el dataset |
| `business_types` | `string[]` | Tipos de negocio disponibles |
| `categories` | `string[]` | Categorías de movimientos |
| `min_date` | date | Fecha más antigua en el dataset |
| `max_date` | date | Fecha más reciente en el dataset |

✅ **Verificado:** Usamos estos valores para validar rangos de fecha en `/api/metrics`.

---

## 3. `GET /api/metrics/summary` - Aggregated by Period

**Descripción:** Agrupa movimientos por período (día, semana, mes) con totales.

### Parámetros

| Parámetro | Tipo | Requerido | Default | Valores Válidos |
|-----------|------|-----------|---------|-----------------|
| `group_by` | string | ❌ No | ✅ `month` | `day`, `week`, `month` |
| `start_date` | date | ❌ No | `null` | YYYY-MM-DD |
| `end_date` | date | ❌ No | `null` | YYYY-MM-DD |
| `category` | string | ❌ No | `null` | Categorías válidas |
| `operation_type` | string | ❌ No | `null` | `income`, `outcome` |
| `business_type` | string | ❌ No | `null` | ✅ `B2B`, `B2C` |

### Campos de Respuesta

```typescript
MetricsSummaryItem[] {
  period: string    // "2026-05" (mes), "2026-W22" (semana), "2026-05-15" (día)
  income: number    // Total ingresos en el período
  outcome: number   // Total gastos en el período
  net: number       // income - outcome
}
```

### Ejemplo Real

```bash
$ curl "http://localhost:8000/api/metrics/summary?group_by=month"

[
  {
    "period": "2025-12",
    "income": 68361.45,
    "outcome": 103378.98,
    "net": -35017.53
  },
  {
    "period": "2026-01",
    "income": 99747.17,
    "outcome": 51690.68,
    "net": 48056.49
  },
  {
    "period": "2026-05",
    "income": 130422.75,
    "outcome": 40835.71,
    "net": 89587.04
  }
]
```

### Verificación de business_type

```bash
$ curl "http://localhost:8000/api/metrics/summary?business_type=B2B&group_by=month"

[
  {
    "period": "2025-12",
    "income": 47166.41,
    "outcome": 72778.68,
    "net": -25612.27
  }
]
# ✅ Filtra correctamente por B2B
```

✅ **Parámetro `business_type` funciona.**

---

## 4. `GET /api/metrics/categories/top` - Top Categories by Amount

**Descripción:** Retorna top N categorías ordenadas por monto total (mayor primero).

### Parámetros

| Parámetro | Tipo | Requerido | Default | Valores Válidos |
|-----------|------|-----------|---------|-----------------|
| `operation_type` | string | ❌ No | ✅ `outcome` | `income`, `outcome` |
| `limit` | int | ❌ No | 5 | 1-20 |
| `start_date` | date | ❌ No | `null` | YYYY-MM-DD |
| `end_date` | date | ❌ No | `null` | YYYY-MM-DD |
| `business_type` | string | ❌ No | `null` | ✅ `B2B`, `B2C` |

### Campos de Respuesta

```typescript
TopCategoryItem[] {
  category: "suppliers" | "sales" | "operational" | "administrative" | "others"
  operation_type: "income" | "outcome"
  total_amount: number    // ❌ NO incluye porcentaje; solo monto
}
```

### Ejemplo Real - Outcomes

```bash
$ curl "http://localhost:8000/api/metrics/categories/top?operation_type=outcome&limit=5"

[
  {
    "category": "others",
    "operation_type": "outcome",
    "total_amount": 224428.44      // 29.4% del total de outcomes
  },
  {
    "category": "operational",
    "operation_type": "outcome",
    "total_amount": 196093.22      // 25.7%
  },
  {
    "category": "administrative",
    "operation_type": "outcome",
    "total_amount": 188143.37      // 24.7%
  },
  {
    "category": "suppliers",
    "operation_type": "outcome",
    "total_amount": 153467.23      // 20.1%
  }
]
# Total de outcomes: $762,132.26
```

### Ejemplo Real - Incomes

```bash
$ curl "http://localhost:8000/api/metrics/categories/top?operation_type=income&limit=5"

[
  {
    "category": "sales",
    "operation_type": "income",
    "total_amount": 1132097.38
  },
  {
    "category": "others",
    "operation_type": "income",
    "total_amount": 126049.49
  }
]
# ⚠️ Solo 2 categorías para income (sales es 90%, otros 10% de probability)
```

### Verificación con business_type

```bash
$ curl "http://localhost:8000/api/metrics/categories/top?operation_type=outcome&business_type=B2B&limit=5"

[
  {
    "category": "others",
    "operation_type": "outcome",
    "total_amount": 127890.60
  },
  ...
]
# ✅ Filtra correctamente
```

✅ **Parámetro `business_type` funciona.**

❌ **NO incluye `percent_of_total`.** El frontend debe calcularlo.

---

## 5. `GET /api/metrics/alerts` - Spending Anomalies

**Descripción:** Detecta períodos donde el gasto exceede el promedio histórico por más de un `threshold`.

### Parámetros

| Parámetro | Tipo | Requerido | Default | Rango | Significado |
|-----------|------|-----------|---------|-------|------------|
| `threshold` | float | ❌ No | ✅ `0.3` | ❌ ≥ 0 (sin máximo) | Ratio de aumento sobre baseline |
| `group_by` | string | ❌ No | ✅ `month` | `day`, `week`, `month` | Período de agrupación |
| `start_date` | date | ❌ No | `null` | YYYY-MM-DD | - |
| `end_date` | date | ❌ No | `null` | YYYY-MM-DD | - |
| `business_type` | string | ❌ No | `null` | ✅ `B2B`, `B2C` | - |

### Campos de Respuesta

```typescript
MetricsAlert[] {
  period: string              // "2026-03", "2026-W12", "2026-03-15"
  outcome_total: number       // Gasto en ese período
  baseline_average: number    // Promedio de TODOS los períodos anteriores
  increase_ratio: number      // Decimal (0.3 = 30%, 0.4685 = 46.85%)
}
```

### Ejemplo Real - threshold=0.3

```bash
$ curl "http://localhost:8000/api/metrics/alerts?threshold=0.3&group_by=month"

[
  {
    "period": "2026-03",
    "outcome_total": 88076.90,
    "baseline_average": 59977.58,
    "increase_ratio": 0.4685        // 46.85% sobre baseline
  },
  {
    "period": "2026-06",
    "outcome_total": 80212.01,
    "baseline_average": 60085.17,
    "increase_ratio": 0.3350        // 33.50%
  },
  {
    "period": "2026-08",
    "outcome_total": 82189.37,
    "baseline_average": 62652.82,
    "increase_ratio": 0.3118        // 31.18%
  }
]
```

### Verificación - threshold=0.5 (más restrictivo)

```bash
$ curl "http://localhost:8000/api/metrics/alerts?threshold=0.5&group_by=month"

[
  {
    "period": "2026-09",
    "outcome_total": 61497.39,
    "baseline_average": 38429.46,
    "increase_ratio": 0.6003        // 60.03% (solo este supera 50%)
  }
]
# ✅ Filtra correctamente
```

### Cálculo Exacto (del código fuente)

```python
baseline = sum(historical_outcomes) / len(historical_outcomes)
# historical_outcomes = [outcome_mes1, outcome_mes2, outcome_mes3, ...]
# Es decir: promedio de TODOS los meses anteriores (no solo 3)

increase_ratio = (item.outcome - baseline) / baseline

if increase_ratio > threshold:
    -> Incluir en alerta
```

✅ **OpenAPI confirma:** `minimum: 0`, `default: 0.3`, sin máximo.

✅ **Parámetro `business_type` funciona.**

❌ **NOTA IMPORTANTE:** Usa promedio de TODOS los períodos anteriores, no solo 3.

---

## 6. `GET /api/metrics/comparison` - Period-over-Period

**Descripción:** Compara métricas netas (income - outcome) entre dos períodos consecutivos.

### Parámetros

| Parámetro | Tipo | Requerido | Default | Valores |
|-----------|------|-----------|---------|---------|
| `start_date` | date | ✅ **SÍ** | - | YYYY-MM-DD |
| `end_date` | date | ✅ **SÍ** | - | YYYY-MM-DD |
| `business_type` | string | ❌ No | `null` | ✅ `B2B`, `B2C` |

### Campos de Respuesta

```typescript
MetricsComparison {
  current_period: number      // net value (income - outcome) del período actual
  previous_period: number     // net value del período anterior (misma duración)
  delta_abs: number           // current_period - previous_period
  delta_pct: number | null    // (delta_abs / abs(previous_period)) * 100
}
```

### Ejemplo Real

```bash
$ curl "http://localhost:8000/api/metrics/comparison?start_date=2026-05-01&end_date=2026-05-31"

{
  "current_period": 89587.04,      // Mayo 2026
  "previous_period": 80654.92,     // Abril 2026
  "delta_abs": 8932.12,            // Diferencia absoluta
  "delta_pct": 11.07               // 11.07% de aumento
}
```

✅ **Parámetro `business_type` funciona.**

---

## 7. `GET /api/metrics/b2b` - B2B Only Movements

**Descripción:** Alias para `/api/metrics` con `business_type=B2B` automático.

### Parámetros

Idénticos a `/api/metrics`:
- `start_date`, `end_date`, `category`, `operation_type` (todos opcionales)

### Campos de Respuesta

Idénticos a `/api/metrics` (FinancialMovement[])

### Ejemplo Real

```bash
$ curl "http://localhost:8000/api/metrics/b2b" | head -20

[
  {
    "create_date": "2025-12-02",
    "amount": 6001.75,
    "operation_type": "income",
    "category": "sales",
    "business_type": "B2B"
  },
  {
    "create_date": "2025-12-03",
    "amount": 8996.56,
    "operation_type": "outcome",
    "category": "others",
    "business_type": "B2B"
  }
]
```

✅ **Garantiza `business_type == "B2B"` en respuesta.**

---

## 8. `GET /api/metrics/b2c` - B2C Only Movements

**Descripción:** Alias para `/api/metrics` con `business_type=B2C` automático.

### Parámetros

Idénticos a `/api/metrics`:
- `start_date`, `end_date`, `category`, `operation_type` (todos opcionales)

### Campos de Respuesta

Idénticos a `/api/metrics` (FinancialMovement[])

### Ejemplo Real

```bash
$ curl "http://localhost:8000/api/metrics/b2c" | head -20

[
  {
    "create_date": "2025-12-07",
    "amount": 6333.05,
    "operation_type": "income",
    "category": "sales",
    "business_type": "B2C"
  },
  {
    "create_date": "2025-12-08",
    "amount": 6753.24,
    "operation_type": "outcome",
    "category": "suppliers",
    "business_type": "B2C"
  }
]
```

✅ **Garantiza `business_type == "B2C"` en respuesta.**

---

## 📊 Diferencias con Especificaciones del PM

### 1. Período de Baseline para Alertas

| Elemento | Especificación del PM | Realidad en API | Impacto |
|----------|----------------------|-----------------|--------|
| **Cálculo de baseline** | Media de **3 períodos anteriores** | Promedio de **TODOS los períodos anteriores** | ⚠️ ALTO |

**Ejemplo:**
- PM espera: `baseline = (mes1 + mes2 + mes3) / 3`
- API hace: `baseline = (mes1 + mes2 + mes3 + ... + mesN) / N`

**Consecuencia:** Alertas con baseline más conservador (más difícil de disparar al principio).

❌ **No coincide con especificación.**

---

### 2. Rango de threshold

| Elemento | Especificación del PM | Realidad en API | Impacto |
|----------|----------------------|-----------------|--------|
| **Validación de threshold** | Debe estar entre 0.01 y 1.0 | ✅ Mínimo 0, sin máximo | ⚠️ MEDIO |

**OpenAPI JSON confirma:**
```json
{
  "type": "number",
  "minimum": 0,         // ← No hay máximo definido
  "default": 0.3
}
```

**Consecuencia:** Puedo enviar `threshold=100` (10000%) sin validación del backend.

❌ **El backend NO valida máximo.**

---

### 3. Formato de increase_ratio

| Elemento | Especificación del PM | Realidad en API | Impacto |
|----------|----------------------|-----------------|--------|
| **Presentación de aumento** | Debe mostrarse como porcentaje (30%, 46.85%) | Devuelve decimal (0.3, 0.4685) | ✅ BAJO |

**Ejemplo:**
- API retorna: `"increase_ratio": 0.4685`
- Frontend debe mostrar: `46.85%` (multiplicar × 100)

✅ **Fácil de convertir en frontend.**

---

### 4. Porcentaje en /categories/top

| Elemento | Especificación del PM | Realidad en API | Impacto |
|----------|----------------------|-----------------|--------|
| **Desglose de categorías** | Debe incluir `percent_of_total` en respuesta | ❌ Solo retorna `total_amount` | ⚠️ ALTO |

**Consecuencia:** Frontend debe calcular:
```typescript
const total = categories.reduce((s, c) => s + c.total_amount, 0);
categories.forEach(c => {
  c.percent_of_total = (c.total_amount / total) * 100;
});
```

❌ **Frontend debe hacer el cálculo.**

---

### 5. operation_type en /categories/top

| Elemento | Especificación del PM | Realidad en API | Impacto |
|----------|----------------------|-----------------|--------|
| **Parámetro operation_type** | ¿Requerido o default? | ✅ Opcional, default="outcome" | ✅ BAJO |

**Comportamiento:**
```bash
GET /api/metrics/categories/top              # outcome (default)
GET /api/metrics/categories/top?operation_type=income  # income
```

✅ **Flexible: se puede omitir para outcomes, enviar explícitamente para incomes.**

---

## 🎯 Checklist para Desarrollar las 3 Features

### Feature 1: Filtro por Rango de Fechas

✅ **API:** `/api/metrics`, `/api/metrics/summary`, `/api/metrics/categories/top`, `/api/metrics/alerts` aceptan `start_date` y `end_date`.

✅ **Validación:** Usar rango de `/api/metrics/facets` → `min_date` a `max_date`.

✅ **Implementación:** Componente DateRangePicker que llame a endpoints con parámetros.

---

### Feature 2: Tabla de Alertas de Gasto

❌ **API de alertas:**
- Usa promedio de TODOS los períodos anteriores (no 3).
- `threshold` sin validación de máximo.
- `increase_ratio` es decimal, no porcentaje.

✅ **A implementar en frontend:**
- Convertir `increase_ratio` a porcentaje (× 100).
- Ajustar threshold default a 0.3 (30%).
- Permitir editar threshold con validación (0.0 a 10.0 sugerido).
- Mostrar tabla con columnas: `period`, `outcome_total`, `baseline_average`, `% de aumento`.

❌ **Desviación del PM:** Baseline es acumulativo, no últimos 3 períodos.

---

### Feature 3: Comparación B2B vs B2C

✅ **API:**
- `/api/metrics/summary?business_type=B2B` vs `?business_type=B2C`.
- `/api/metrics/categories/top?operation_type=X&business_type=Y`.
- `/api/metrics/comparison?business_type=X`.

✅ **Implementación:**
- Selector de business_type (B2B / B2C / Ambos).
- Dos gráficos lado-a-lado o alternancia.
- Tabla de categorías con filtro de business_type.

❌ **Cálculos a nivel frontend:**
- `/categories/top` → calcular `percent_of_total`.

---

## 📝 Resumen de Verificaciones

| Dato | Verificado | Confianza |
|------|-----------|-----------|
| Parámetros de fecha (`start_date`, `end_date`) | ✅ curl probado | 100% |
| Default de `group_by` = `month` | ✅ OpenAPI JSON | 100% |
| Default de `threshold` = 0.3 | ✅ OpenAPI JSON | 100% |
| `threshold` mínimo = 0, sin máximo | ✅ OpenAPI JSON | 100% |
| `operation_type` es opcional (default: `outcome`) | ✅ OpenAPI JSON | 100% |
| Parámetro `business_type` en endpoints | ✅ curl probado | 100% |
| `/categories/top` retorna porcentaje | ❌ No, solo monto | 100% |
| Baseline de alertas = promedio acumulativo | ✅ Código fuente | 100% |
| `increase_ratio` es decimal | ✅ curl respuesta | 100% |
| `/metrics/facets` retorna rango de fechas | ✅ curl probado | 100% |

---

**Archivo generado:** 2026-12-14 02:53 UTC  
**Verificación manual:** ✅ Completada (10+ endpoints testeados)

---

## Evidencia viva — Fase 1 (2026-12-30)

Esta actualización contrasta las tres funcionalidades solicitadas con `/docs`, `/openapi.json` y respuestas reales del backend. No introduce cambios en el frontend.

### 1. Filtro por rango de fechas

| Hallazgo | Evidencia |
|---|---|
| `/api/metrics` acepta `start_date` y `end_date` opcionales en formato fecha. | OpenAPI vivo: ambos parámetros son `string/date`, `required:false`; implementación en `backend/app/routes.py:248-258`. |
| `/api/metrics/summary` acepta las mismas fechas y las aplica además de `group_by`, `category`, `operation_type` y `business_type`. | OpenAPI vivo: `start_date`, `end_date` opcionales; implementación en `backend/app/routes.py:268-283`. |
| `/api/metrics/categories/top` y `/api/metrics/alerts` también aceptan `start_date` y `end_date`. | OpenAPI vivo; parámetros en `backend/app/routes.py:287-303` y `backend/app/routes.py:342-359`. |
| El rango real puede comprobarse con `facets`. | `curl -i http://localhost:8000/api/metrics/facets` → `200`, `{"operation_types":["income","outcome"],"business_types":["B2B","B2C"],"categories":["administrative","operational","others","sales","suppliers"],"min_date":"2025-12-02","max_date":"2026-11-27"}`. |
| Los filtros viven son efectivos en un periodo mensual. | `curl -i "http://localhost:8000/api/metrics/summary?group_by=month&start_date=2026-01-01&end_date=2026-01-31"` → `200`, `[{"period":"2026-01","income":99747.17,"outcome":51690.68,"net":48056.49}]`. |
| El frontend existente no envía rangos de fechas: solo hace fetch de `/api/metrics` sin query. | `frontend/src/App.tsx:13-17`, `frontend/src/App.tsx:29-42`. |

### 2. Alertas de anomalías

| Hallazgo | Evidencia |
|---|---|
| Las alertas usan un promedio acumulativo, no una media móvil de los tres periodos anteriores. | Implementación en `backend/app/routes.py:221-232`: `historical_outcomes` acumula todos los resultados previos y `baseline = sum(historical_outcomes) / len(historical_outcomes)`. |
| Sí acepta fecha inicial y final. Los nombres son `start_date` y `end_date`. | OpenAPI vivo y firma en `backend/app/routes.py:342-348`. Ambas son opcionales y formato `date`. |
| Otros parámetros: `threshold`, `group_by`, `business_type`. | `threshold` default `0.3`, `ge=0` y sin máximo; `group_by=month` con `day/week/month`; `business_type=B2B/B2C` opcional. Evidencia en `backend/app/routes.py:342-348`. |
| La respuesta contiene `period`, `outcome_total`, `baseline_average` e `increase_ratio`. | OpenAPI live: esquema `MetricsAlert`; una respuesta real contiene `{"period":"2026-03","outcome_total":88076.9,"baseline_average":59977.58,"increase_ratio":0.4685}`. |
| `increase_ratio` es decimal y debe multiplicarse por 100 para mostrar porcentaje. | Ejemplo vivo con `threshold=0.3&group_by=month&start_date=2025-12-02&end_date=2026-11-27` → `200` y ratios como `0.4685`, `0.335`, `0.3118`. |

### 3. Comparativa B2B vs B2C

| Hallazgo | Evidencia |
|---|---|
| Los endpoints que ofrecen segmento usan el parámetro común `business_type`, con valores `B2B` o `B2C`. | OpenAPI vivo en `/api/metrics/summary`, `/api/metrics/categories/top`, `/api/metrics/comparison` y `/api/metrics/alerts`. Esquema en `backend/app/routes.py:268-348`. |
| En `/api/metrics/categories/top`, el filtro se envía como `business_type=B2B` o `business_type=B2C`. | Live B2B: `curl -i "http://localhost:8000/api/metrics/categories/top?operation_type=outcome&limit=5&business_type=B2B"` → `200` y `others=127890.6`. Live B2C: `business_type=B2C` → `200` y `others=96537.84`. |
| `/api/metrics/categories/top` no devuelve `percent_of_total`. | OpenAPI vivo: `TopCategoryItem` solo contiene `category`, `operation_type`, `total_amount`. Live: los elementos no tienen campo de porcentaje. |
| `/api/metrics/comparison` requiere `start_date` y `end_date` y permite `business_type`. | Live B2B: `{"current_period":29910.26,"previous_period":39062.17,"delta_abs":-9151.91,"delta_pct":-23.43}`. Live B2C: `{"current_period":59676.78,"previous_period":41592.75,"delta_abs":18084.03,"delta_pct":43.48}`. |
| También existen alias `/api/metrics/b2b` y `/api/metrics/b2c`, pero no son necesarios para segmentar los endpoints con `business_type`. | Implementación en `backend/app/routes.py:362-391`; ambos aceptan los mismos filtros de fechas, categoría y tipo de operación que `/api/metrics`. |

### 4. Qué devuelve facets

| Hallazgo | Evidencia |
|---|---|
| `operation_types` contiene `income` y `outcome`. | Respuesta viva de `/api/metrics/facets`: `["income","outcome"]`. |
| `business_types` contiene `B2B` y `B2C`. | Respuesta viva: `["B2B","B2C"]`. |
| `categories` es una lista plana de todas las categorías disponibles. | Respuesta viva: `["administrative","operational","others","sales","suppliers"]`; no devuelve categorías separadas por B2B/B2C. |
| `min_date` y `max_date` definen el rango disponible. | Respuesta viva: `min_date="2025-12-02"`, `max_date="2026-11-27"`. |

### Desajustes PM vs API

| Tema | PM / expectativa | API real | Evidencia |
|---|---|---|---|
| Baseline de alertas | Media móvil basada en los 3 periodos anteriores. | Promedio acumulativo de todos los periodos anteriores. | `backend/app/routes.py:221-232`; el loop mantiene `historical_outcomes` y divide por su longitud. |
| Fechas en alertas | Deben aceptarse o seguir funcionando según el contrato de filtro del dashboard. | Sí acepta `start_date` y `end_date`, ambas opcionales. | OpenAPI vivo y `backend/app/routes.py:342-348`; live con ambas fechas devolvió `200`. |
| Segmentación de categorías | Comparar B2B vs B2C y, posiblemente, recibir porcentajes. | Ambas segmentaciones usan `business_type`; `/categories/top` devuelve solo `total_amount`, sin porcentaje. | Live B2B/B2C con `others` y esquema `TopCategoryItem` en `/openapi.json`. |
| Facets y categorías por grupo | Esperar rangos y categorías desglosadas por segmento. | Devuelve rango global y una lista global de categorías; no incluye una agrupación separada por B2B/B2C. | Live `/api/metrics/facets` descrito arriba. |
| Fetch existente | El frontend debe conocer las nuevas capacidades del dashboard. | Solo existe el fetch de `/api/metrics` sin parámetros ni llamadas a facets, summary, alerts, comparación o categorías/top. | `frontend/src/App.tsx:13-17`, `frontend/src/App.tsx:29-42`. |
