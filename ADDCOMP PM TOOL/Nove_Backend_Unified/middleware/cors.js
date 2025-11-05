const cors = require("cors");
const config = require("../config/environment");

const corsMiddleware = cors({
  origin: config.cors.allowedOrigins,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization", "auth-token"],
});

module.exports = corsMiddleware;
