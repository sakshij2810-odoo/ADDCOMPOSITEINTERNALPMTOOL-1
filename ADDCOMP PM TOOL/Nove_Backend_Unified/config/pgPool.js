const { Pool } = require("pg");

let pool;

const getPool = () => {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 30000,
    });

    pool.on("error", (err) => {
      console.error("❌ Unexpected error on idle client", err);
    });

    console.log("✅ PostgreSQL Pool initialized (max 5 connections)");
  }

  return pool;
};

const closePool = async () => {
  if (pool) {
    await pool.end();
    console.log("🔌 PostgreSQL Pool closed");
  }
};

module.exports = {
  getPool,
  closePool,
};
