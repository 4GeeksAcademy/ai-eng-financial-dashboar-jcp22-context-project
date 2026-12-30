import type { BusinessType, GroupBy, OperationType } from "./api-types";

/** Optional date bounds accepted by date-filtered metrics endpoints. */
export interface DateRangeFilter {
  /** Inclusive lower bound; omit or pass null for no lower bound, otherwise a valid ISO calendar date in YYYY-MM-DD format. */
  start_date?: string | null;
  /** Inclusive upper bound; omit or pass null for no upper bound, otherwise a valid ISO calendar date in YYYY-MM-DD format. */
  end_date?: string | null;
}

/** Query parameters accepted by GET /api/metrics/alerts. */
export interface AlertsParams extends DateRangeFilter {
  /** Minimum increase ratio; any number greater than or equal to 0, with API default 0.3 (30%). */
  threshold?: number;
  /** Period grouping; one of "day", "week", or "month", with API default "month". */
  group_by?: GroupBy;
  /** Optional business segment filter; "B2B" or "B2C", null or omitted means no segment filter. */
  business_type?: BusinessType | null;
}

/** Query parameters accepted by GET /api/metrics/categories/top. */
export interface TopCategoriesParams extends DateRangeFilter {
  /** Operation filter; "income" or "outcome", with API default "outcome". */
  operation_type?: OperationType;
  /** Maximum number of categories; integer from 1 through 20 inclusive, with API default 5. */
  limit?: number;
  /** Optional business segment filter; "B2B" or "B2C", null or omitted means no segment filter. */
  business_type?: BusinessType | null;
}