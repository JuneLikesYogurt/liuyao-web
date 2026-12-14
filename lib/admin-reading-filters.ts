export const ADMIN_FILTER_KEYS = [
  "title", "date_from", "date_to", "month_branch", "day_branch",
  "source", "name", "fulfilled", "q", "has_feedback"
] as const;

export function adminReadingFilters(params: Pick<URLSearchParams, "get">): URLSearchParams {
  const result = new URLSearchParams();
  for (const key of ADMIN_FILTER_KEYS) {
    const value = params.get(key)?.trim();
    if (value) result.set(key, value);
  }
  return result;
}
