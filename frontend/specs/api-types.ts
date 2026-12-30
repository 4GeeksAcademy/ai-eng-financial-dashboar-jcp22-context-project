/** Operation values accepted and returned by the metrics API. */
export type OperationType = "income" | "outcome";

/** Business segments accepted and returned by the metrics API. */
export type BusinessType = "B2B" | "B2C";

/** Category values accepted and returned by the metrics API. */
export type Category =
  | "suppliers"
  | "sales"
  | "operational"
  | "administrative"
  | "others";

/** Period granularities accepted by summary and alerts endpoints. */
export type GroupBy = "day" | "week" | "month";

/** JSON response from GET /api/metrics/facets. */
export interface FacetsResponse {
  /** Available operation values: "income" or "outcome"; returned as an array. */
  operation_types: OperationType[];
  /** Available business segments: "B2B" or "B2C"; returned as an array. */
  business_types: BusinessType[];
  /** Available movement categories; values are the Category literals, returned as an array. */
  categories: Category[];
  /** Earliest available movement date; required non-null ISO calendar date in YYYY-MM-DD format. */
  min_date: string;
  /** Latest available movement date; required non-null ISO calendar date in YYYY-MM-DD format. */
  max_date: string;
}

/** One alert returned by GET /api/metrics/alerts. */
export interface AlertEntry {
  /** Grouped period; string formatted as YYYY-MM, YYYY-Www, or YYYY-MM-DD for month, week, or day. */
  period: string;
  /** Spending total for this period; non-negative USD number, rounded to two decimal places. */
  outcome_total: number;
  /** Positive USD average of all earlier periods in the filtered summary, rounded to two decimal places; cumulative, not a three-period moving average. */
  baseline_average: number;
  /** Positive increase over the cumulative baseline as a decimal ratio (for example, 0.3 means 30%); rounded to four decimal places. */
  increase_ratio: number;
}

/** JSON array response from GET /api/metrics/alerts. */
export type AlertsResponse = AlertEntry[];

/** One category total returned by GET /api/metrics/categories/top. */
export interface CategoryEntry {
  /** Category identifier; one of suppliers, sales, operational, administrative, or others. */
  category: Category;
  /** Operation associated with the total; either "income" or "outcome". */
  operation_type: OperationType;
  /** Aggregated category amount; non-negative USD number, rounded to two decimal places. */
  total_amount: number;
}

/** JSON array response from GET /api/metrics/categories/top. */
export type TopCategoriesResponse = CategoryEntry[];

/** One period total returned by GET /api/metrics/summary and used as alert input. */
export interface SummaryEntry {
  /** Grouped period; string formatted as YYYY-MM, YYYY-Www, or YYYY-MM-DD for month, week, or day. */
  period: string;
  /** Total income for the period; non-negative USD number, rounded to two decimal places. */
  income: number;
  /** Total spending for the period; non-negative USD number, rounded to two decimal places. */
  outcome: number;
  /** Net amount (income minus outcome); signed USD number, rounded to two decimal places. */
  net: number;
}

/** JSON array response from GET /api/metrics/summary. */
export type SummaryResponse = SummaryEntry[];