const { PrismaClient } = require("@prisma/client");

let prisma;

const getDatabaseClient = () => {
  if (!prisma) {
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: process.env.DATABASE_URL,
        },
      },
      log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
    });

    console.log("✅ Database connection initialized");
  }

  return prisma;
};

const closeDatabaseConnection = async () => {
  if (prisma) {
    await prisma.$disconnect();
    console.log("🔌 Database connection closed");
  }
};

module.exports = {
  getDatabaseClient,
  closeDatabaseConnection,
};
