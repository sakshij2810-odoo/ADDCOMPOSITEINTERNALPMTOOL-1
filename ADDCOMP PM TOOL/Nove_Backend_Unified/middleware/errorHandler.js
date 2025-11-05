const { createApiResponse, createApiError } = require("../utils/apiResponse");

const errorHandler = (err, req, res, next) => {
  console.error("❌ Error occurred:", err);

  const statusCode = err.statusCode || 500;
  const errorCode = err.code || "INTERNAL_SERVER_ERROR";
  const errorMessage = err.message || "An unexpected error occurred";

  res.status(statusCode).json(
    createApiResponse(
      false,
      null,
      createApiError(errorCode, errorMessage)
    )
  );
};

module.exports = errorHandler;
