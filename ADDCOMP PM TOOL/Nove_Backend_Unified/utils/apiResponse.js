const createApiResponse = (success, data = null, error = null) => {
  return {
    success,
    data,
    error,
    timestamp: new Date().toISOString(),
  };
};

const createApiError = (code, message) => {
  return {
    code,
    message,
  };
};

const formatPaginatedResponse = ({ items, total, limit, offset, meta = {} }) => {
  const safeTotal = Math.max(0, parseInt(total) || 0);
  const safeLimit = Math.max(1, parseInt(limit) || 25);
  const safeOffset = Math.max(0, parseInt(offset) || 0);
  
  return {
    success: true,
    data: items,
    pagination: {
      total: safeTotal,
      limit: safeLimit,
      offset: safeOffset,
      page: Math.floor(safeOffset / safeLimit) + 1,
      totalPages: Math.ceil(safeTotal / safeLimit),
    },
    meta,
    timestamp: new Date().toISOString(),
  };
};

module.exports = {
  createApiResponse,
  createApiError,
  formatPaginatedResponse,
};
