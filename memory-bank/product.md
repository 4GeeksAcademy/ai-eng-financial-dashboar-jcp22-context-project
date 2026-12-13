# Product Overview - Financial Metrics Dashboard

## Purpose
Interactive dashboard for visualizing financial metrics (income, outcome, profit, profit margin) based on mock financial movements without data persistence.

**Evidence:** README.md:16, README.es.md:16 state "dashboard de métricas financieras"

## Core Features
1. **KPI Summary Cards**: Display totalIncome, totalOutcome, profit, profitPercent
   - **Evidence:** App.tsx:34-36; KPIRow.tsx renders KPI cards
   
2. **Time-Series Charts**: Month-by-month aggregated income/outcome and profit percentage
   - **Evidence:** App.tsx:34-36; IncomeOutcomeChart.tsx, ProfitPercentChart.tsx use Recharts
   
3. **Business Segmentation**: Filter data by B2B/B2C business type
   - **Evidence:** routes.py:21-26 (FinancialMovement.business_type); endpoints GET /api/metrics/b2b, /api/metrics/b2c (routes.py:200-220, 262-278)
   
4. **Category & Date Filtering**: Query by category, operation type, date range
   - **Evidence:** routes.py:200-220 (Query parameters); 9 total endpoints with filter combinations

## Target User
Educational context: students learning full-stack development with React + FastAPI.

**Evidence:** README.md:21-22 mentions 4Geeks Academy context

## Data Model
- **FinancialMovement**: create_date (ISO string), amount (float), operation_type (income|outcome), category (suppliers|sales|operational|administrative|others), business_type (B2B|B2C)
- **KPIMetrics**: totalIncome, totalOutcome, profit, profitPercent
- **MonthlyDataPoint**: month (string), income, outcome, profitPercent

**Evidence:** routes.py:21-26 (Pydantic models); financial-types.ts for frontend interfaces

## Data Generation
Mock data regenerated per request with seed=42 for reproducibility; no persistence layer.

**Evidence:** routes.py:94-105 (generate_mock_movements function with random seed)
