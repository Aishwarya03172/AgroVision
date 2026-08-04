/**
 * Soft pagination helpers. When page/pageSize are omitted, callers keep
 * returning plain arrays (API contract preserved) but still apply a safety cap.
 */
export const LIST_SAFETY_LIMIT = 500;

export function parsePagination(query: {
  page?: unknown;
  pageSize?: unknown;
  limit?: unknown;
}) {
  const rawPage = Number(query.page);
  const rawSize = Number(query.pageSize ?? query.limit);

  const page =
    Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : undefined;
  const pageSize =
    Number.isFinite(rawSize) && rawSize > 0
      ? Math.min(100, Math.floor(rawSize))
      : undefined;

  if (page && pageSize) {
    return {
      page,
      pageSize,
      skip: (page - 1) * pageSize,
      take: pageSize,
      paginated: true as const,
    };
  }

  return {
    page: 1,
    pageSize: LIST_SAFETY_LIMIT,
    skip: 0,
    take: LIST_SAFETY_LIMIT,
    paginated: false as const,
  };
}
