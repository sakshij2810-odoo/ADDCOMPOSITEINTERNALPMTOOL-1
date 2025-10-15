import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://sakshikalyanjadhav@localhost:5432/pm_platform",
});

pool.on("error", (err) => {
  console.error("❌ Unexpected database error:", err);
});

export const connectDatabase = async () => {
  try {
    await pool.query("SELECT NOW()");
    console.log("✅ Database connected successfully");
  } catch (error) {
    console.error("❌ Database connection failed:", error);
    throw error;
  }
};

export const getPool = () => pool;

export default pool;
