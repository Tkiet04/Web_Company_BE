interface ListQueryResult<T = Record<string, any>> {
  filters: T;
  pagination: {
    pageNum: number;
    pageSize: number;
  };
}

export const extractListQueryParams = <T = Record<string, any>>(
  query: Record<string, any>
): ListQueryResult<T> => {
  const { page, pageNum, pageSize, ...rest } = query;

  // Pagination
  const parsedPageNum = Math.max(Number(pageNum || page) || 1, 1);
  const parsedPageSize = Math.max(Number(pageSize) || 10, 1);

  // Parse boolean-like fields in filters (shallow only)
  const parsedFilters: Record<string, any> = { ...rest };
  Object.entries(parsedFilters).forEach(([key, value]) => {
    if (typeof value === "string") {
      if (value.toLowerCase() === "true") parsedFilters[key] = true;
      else if (value.toLowerCase() === "false") parsedFilters[key] = false;
    }
  });

  return {
    pagination: {
      pageNum: parsedPageNum,
      pageSize: parsedPageSize,
    },
    filters: parsedFilters as T,
  };
};
