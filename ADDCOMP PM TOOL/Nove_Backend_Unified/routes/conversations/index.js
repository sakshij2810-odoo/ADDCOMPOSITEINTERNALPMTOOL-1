const express = require("express");
const { createApiResponse } = require("../../utils/apiResponse");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Conversations service is running",
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
