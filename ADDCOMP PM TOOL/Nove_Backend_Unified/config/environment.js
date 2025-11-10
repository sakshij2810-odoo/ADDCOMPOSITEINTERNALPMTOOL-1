require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env") });

const config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || "development",
  databaseUrl: process.env.DATABASE_URL,
  
  jwt: {
    secret: process.env.JWT_SECRET || "your-secret-key-change-in-production",
    expiresIn: process.env.JWT_EXPIRES_IN || "24h",
  },

  google: {
    oauthClientId: process.env.GOOGLE_OAUTH_CLIENT_ID,
    oauthClientSecret: process.env.GOOGLE_CLIENT_SECRET,
    serviceAccountClientId: process.env.GOOGLE_SERVICE_CLIENT_ID,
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
