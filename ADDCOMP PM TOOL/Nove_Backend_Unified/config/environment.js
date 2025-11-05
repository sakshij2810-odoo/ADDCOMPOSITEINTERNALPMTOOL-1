require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env") });

const config = {
  port: process.env.PORT || 3100,
  nodeEnv: process.env.NODE_ENV || "development",
  databaseUrl: process.env.DATABASE_URL,
  
  jwt: {
    secret: process.env.JWT_SECRET || "your-secret-key-change-in-production",
    expiresIn: process.env.JWT_EXPIRES_IN || "24h",
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    serviceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    serviceAccountPrivateKey: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
  },

  replit: {
    domain: process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS,
    publishedDomain: "addcompositeinternalpmtool-1-sakshijadhav26.replit.app",
  },

  cors: {
    allowedOrigins: [
      "http://localhost:8004",
      "http://localhost:8005",
      "http://localhost:5000",
      `https://${process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS}`,
      `https://${process.env.REPLIT_DEV_DOMAIN || process.env.REPLIT_DOMAINS}:5000`,
      "https://addcompositeinternalpmtool-1-sakshijadhav26.replit.app",
      "http://addcompositeinternalpmtool-1-sakshijadhav26.replit.app",
    ],
  },
};

module.exports = config;
