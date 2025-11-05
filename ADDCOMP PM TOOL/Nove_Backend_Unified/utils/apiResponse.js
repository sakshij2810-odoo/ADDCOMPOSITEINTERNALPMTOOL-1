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

module.exports = {
  createApiResponse,
  createApiError,
};
